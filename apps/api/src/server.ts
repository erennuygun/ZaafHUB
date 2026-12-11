import { randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import express, { type ErrorRequestHandler, type Request, type RequestHandler } from 'express';
import { MODEL_PROVIDERS, type ModelProvider } from '@zaafhub/shared';
import { ProviderError } from './ai.js';
import { CASES } from './cases.js';
import { checkHostedModel, hostedModelId, listHostedModels } from './hosted-models.js';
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

function privateHost(host: string) {
  return /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(host);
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
  const token = randomBytes(32).toString('hex');
  const cases = new Map(CASES.map((item) => [item.task.id, item]));
  const tasks = CASES.map((item) => item.task);
  const originList = new Set(
    [options.port ?? 8790, 5175].flatMap((port) =>
      ['localhost', '127.0.0.1', '[::1]'].map((host) => `http://${host}:${port}`),
    ),
  );
  let pairing: { code: string; expiresAt: number; failures: number } | undefined;
  let providerBusy = false;
  let providerRemaining = 20;
  let providerWindow = Date.now() + 60_000;

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    let host;
    try {
      host = new URL(`http://${req.get('host') ?? ''}`).hostname;
    } catch {
      return res.status(400).json({ message: 'Invalid host.' });
    }
    const allowed =
      ['localhost', '127.0.0.1', '[::1]', '10.0.2.2'].includes(host) ||
      (options.allowLan && privateHost(host));
    if (!allowed || (req.get('origin') && !originList.has(req.get('origin')!))) {
      return res.status(403).json({ message: 'This origin is not allowed.' });
    }
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    });
    if (
      req.path.startsWith('/api/') &&
      !['GET', 'HEAD'].includes(req.method) &&
      !req.is('application/json')
    ) {
      return res.status(415).json({ message: 'Send a JSON request.' });
    }
    next();
  });
  app.use(express.json({ limit: '8kb', strict: true }));

  const isWeb = (req: Request) =>
    loopback(req.socket.remoteAddress) && sameToken(req.get('x-zaafhub-control') ?? '', token);
  const isMobile = (req: Request) => store.isPaired((req.get('authorization') ?? '').replace(/^Bearer /, ''));
  const control: RequestHandler = (req, res, next) => {
    if (!isWeb(req)) return res.status(401).json({ message: 'Open ZaafHUB in the local browser.' });
    next();
  };
  const catalog = (study = false) => {
    const findings = store.findings();
    const completed = new Set(findings.map((item) => item.taskId));
    return {
      tasks: tasks.map((task) =>
        study || completed.has(task.id) ? task : { ...task, title: task.asset, reference: '' },
      ),
      findings,
    };
  };

  app.get('/api/health', (_req, res) => res.json({ name: 'ZaafHUB', cases: tasks.length }));
  app.get('/api/bootstrap', (req, res) => {
    if (!loopback(req.socket.remoteAddress) || req.get('x-zaafhub-client') !== 'web') {
      return res.status(403).json({ message: 'The web controls are available on the host computer.' });
    }
    res.json({ ...catalog(req.query.study === '1'), controlToken: token });
  });
  app.get('/api/mobile/catalog', (req, res) => {
    if (!isMobile(req)) return res.status(401).json({ message: 'Pair the mobile client first.' });
    const data = catalog();
    res.json({ ...data, tasks: data.tasks.filter((task) => task.track === 'mobile') });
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

  app.post('/api/tasks/:id/answer', (req, res) => {
    const web = isWeb(req);
    if (!web && !isMobile(req))
      return res.status(401).json({ message: 'A local session or paired device is required.' });
    const item = cases.get(String(req.params.id));
    if (!item || (!web && item.task.track !== 'mobile'))
      return res.status(404).json({ message: 'Case not found.' });
    const choice = req.body?.choice;
    if (!Number.isInteger(choice) || choice < 0 || choice >= item.task.choices.length) {
      return res.status(400).json({ message: 'Choose one of the available controls.' });
    }
    const correct = choice === item.control;
    if (correct) store.complete(item.task.id, item.task.points);
    res.json({
      correct,
      findings: store.findings(),
      ...(correct ? { verification: item.verification } : {}),
    });
  });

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
  app.use('/api', (_req, res) => res.status(404).json({ message: 'API route not found.' }));
  if (options.webDirectory && existsSync(join(options.webDirectory, 'index.html'))) {
    app.use(express.static(options.webDirectory, { index: false, dotfiles: 'deny' }));
    app.get('/', (_req, res) => res.sendFile(join(options.webDirectory!, 'index.html')));
  }
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ProviderError) return res.status(error.status).json({ message: error.message });
    if (error.type === 'entity.too.large')
      return res.status(413).json({ message: 'Request body too large.' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' });
    res.status(500).json({ message: 'The request could not be completed.' });
  };
  app.use(errors);
  return {
    server,
    async close() {
      if (server.listening)
        await new Promise<void>((resolve, reject) =>
          server.close((error) => (error ? reject(error) : resolve())),
        );
      store.close();
    },
  };
}
