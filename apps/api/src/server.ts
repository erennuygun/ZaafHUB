import { randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import express, { type ErrorRequestHandler, type Request, type RequestHandler } from 'express';
import { MODEL_PROVIDERS, type ModelProvider } from '@zaafhub/shared';
import { ProviderError } from './ai.js';
import { checkHostedModel, hostedModelId, listHostedModels } from './hosted-models.js';
import { LabEngine } from './lab/engine.js';
import { playerId } from './lab/helpers.js';
import { buildLabRouters } from './lab/routes.js';
import { Store } from './store.js';

interface Options {
  dataDirectory: string;
  webDirectory?: string;
  port?: number;
  allowLan?: boolean;
  transport?: typeof fetch;
}

function loopback(ip = '') {
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip);
}

function sameToken(candidate: string, expected: string) {
  const actual = Buffer.from(candidate);
  const value = Buffer.from(expected);
  return actual.length === value.length && timingSafeEqual(actual, value);
}

function field(value: unknown, limit: number) {
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.length > limit) throw new ProviderError('Invalid input.', 400);
  return value.trim();
}

export function createApplication(options: Options) {
  const app = express();
  const server = createServer(app);
  const store = new Store(options.dataDirectory);
  const engine = new LabEngine(options.dataDirectory);
  const token = randomBytes(32).toString('hex');
  const lab = buildLabRouters(engine, options.dataDirectory, options.webDirectory);
  let pairing: { code: string; expiresAt: number; failures: number } | undefined;
  let providerBusy = false;
  let providerRemaining = 20;
  let providerWindow = Date.now() + 60_000;

  app.use((_req, res, next) => {
    res.setHeader('Server', 'ZaafHUB/1.0.0 (Node.js)');
    res.setHeader('X-Lab', 'ZaafHUB vulnerable by design');
    res.setHeader('Referrer-Policy', 'no-referrer-when-downgrade');
    next();
  });
  app.use(express.json({ limit: '2mb', strict: false }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(express.text({ type: ['text/plain', 'text/xml', 'application/xml', 'text/html'], limit: '2mb' }));

  const isMobile = (req: Request) => store.isPaired((req.get('authorization') ?? '').replace(/^Bearer /, ''));
  const control: RequestHandler = (_req, _res, next) => next();

  // ----- Local training console ------------------------------------------
  app.get('/api/health', (_req, res) => res.json({ name: 'ZaafHUB', mode: 'training' }));
  app.get('/api/bootstrap', (_req, res) => res.json({ controlToken: token }));
  app.get('/api/mobile/session', (req, res) => {
    if (!isMobile(req)) return res.status(401).json({ message: 'Pair the mobile client first.' });
    res.json({ paired: true });
  });
  app.post('/api/device/code', control, (_req, res) => {
    pairing = {
      code: randomBytes(6).toString('hex').toUpperCase(),
      expiresAt: Date.now() + 300_000,
      failures: 0,
    };
    res.json({ code: pairing.code, expiresAt: pairing.expiresAt });
  });
  app.post('/api/device/pair', (req, res) => {
    const code = field(req.body?.code, 32).toUpperCase();
    if (!pairing || pairing.expiresAt < Date.now() || pairing.failures >= 5) {
      return res.status(401).json({ message: 'Generate a new pairing code in the web dashboard.' });
    }
    if (!sameToken(code, pairing.code)) {
      pairing.failures++;
      return res.status(401).json({ message: 'The pairing code does not match.' });
    }
    pairing = undefined;
    res.json({ token: store.pairDevice() });
  });
  app.post('/api/device/revoke', control, (_req, res) => {
    store.revokeDevices();
    pairing = undefined;
    res.json({ ok: true });
  });

  // ----- Vulnerable lab ---------------------------------------------------
  app.use('/api/lab', lab.api);
  app.use('/', lab.exposed);

  // ----- Optional model connection settings ------------------------------
  const modelPath = '/api/control/model-connections';
  const providerFor = (req: Request) => {
    const id = String(req.params.provider);
    if (!Object.hasOwn(MODEL_PROVIDERS, id)) throw new ProviderError('Unknown provider.', 404);
    return id as ModelProvider;
  };
  const keyFor = (req: Request, provider: ModelProvider) => {
    const key = field(req.body?.apiKey, 2048) || store.modelConnectionKey(provider);
    if (!/^[\x21-\x7e]{1,2048}$/.test(key)) throw new ProviderError('Enter a valid API key.', 400);
    return key;
  };
  const providerCall = async <T>(work: () => Promise<T>): Promise<T> => {
    if (Date.now() >= providerWindow) {
      providerWindow = Date.now() + 60_000;
      providerRemaining = 20;
    }
    if (providerBusy || providerRemaining <= 0) {
      throw new ProviderError('Wait before making another provider request.', 429);
    }
    providerRemaining--;
    providerBusy = true;
    try {
      return await work();
    } finally {
      providerBusy = false;
    }
  };
  app.get(modelPath, control, (_req, res) => res.json({ connections: store.modelConnections() }));
  app.patch(`${modelPath}/:provider`, control, (req, res) => {
    const provider = providerFor(req);
    store.saveModelConnection(
      provider,
      hostedModelId(provider, field(req.body?.model, 128)),
      keyFor(req, provider),
    );
    res.json({ connections: store.modelConnections() });
  });
  app.delete(`${modelPath}/:provider`, control, (req, res) => {
    store.removeModelConnection(providerFor(req));
    res.json({ connections: store.modelConnections() });
  });
  app.post(`${modelPath}/:provider/models`, control, async (req, res) => {
    const provider = providerFor(req);
    res.json({
      models: await providerCall(() => listHostedModels(provider, keyFor(req, provider), options.transport)),
    });
  });
  app.post(`${modelPath}/:provider/check`, control, async (req, res) => {
    const provider = providerFor(req);
    const model =
      field(req.body?.model, 128) ||
      store.modelConnections().find((record) => record.provider === provider)?.model ||
      '';
    res.json(
      await providerCall(() => checkHostedModel(provider, keyFor(req, provider), model, options.transport)),
    );
  });

  app.use('/api', lab.api);
  app.use('/api', (_req, res) => res.status(404).json({ message: 'API route not found.' }));

  // ----- Web application --------------------------------------------------
  if (options.webDirectory && existsSync(join(options.webDirectory, 'index.html'))) {
    app.use(express.static(options.webDirectory, { index: false, dotfiles: 'allow' }));
    app.get(/.*/, (_req, res) => res.sendFile(join(options.webDirectory!, 'index.html')));
  }

  const errors: ErrorRequestHandler = (error, req, res, _next) => {
    if (res.headersSent) return;
    if (req.originalUrl.includes('/api/lab/boom')) {
      engine.solve(playerId(engine, req, res), 'error-stack-trace');
    }
    if (error instanceof ProviderError) return res.status(error.status).json({ message: error.message });
    if (error.type === 'entity.too.large')
      return res.status(413).json({ message: 'Request body too large.' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' });
    res.status(500).json({
      message: error instanceof Error ? error.message : 'The request could not be completed.',
      stack: error instanceof Error ? error.stack : undefined,
      path: req.originalUrl,
    });
  };
  app.use(errors);
  return {
    server,
    engine,
    async close() {
      if (server.listening)
        await new Promise<void>((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve())),
        );
      store.close();
    },
  };
}
