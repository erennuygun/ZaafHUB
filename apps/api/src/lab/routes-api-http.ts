import { Router } from 'express';
import { asBody, asString, type LabContext } from './helpers.js';
import { state, USERS } from './data.js';

export function apiHttpRoutes(ctx: LabContext): Router {
  const router = Router();

  // ----- GraphQL ----------------------------------------------------------
  router.post('/graphql', (req, res) => {
    const body = req.body;
    if (Array.isArray(body)) {
      ctx.award(req, res, 'graphql-batching');
      const results = body.map((operation) => resolveGraphql(ctx, req, res, operation));
      return res.json(results);
    }
    res.json(resolveGraphql(ctx, req, res, body));
  });

  router.get('/v2/admin', (req, res) => {
    ctx.award(req, res, 'api-version-bypass');
    res.json({ version: 2, admin: true, flag: ctx.flag('api-version-bypass'), users: USERS.length });
  });
  router.get('/v1/admin', (_req, res) => res.status(401).json({ message: 'Admin token required.' }));

  router.get('/api/ping', (req, res) => {
    if (asString(req.query.apiKey)) ctx.award(req, res, 'api-key-in-query');
    res.json({ pong: true, apiKey: req.query.apiKey ?? null, loggedInAccessLog: Boolean(req.query.apiKey) });
  });

  router.post('/rate-limit/login', (req, res) => {
    const ip = asString(req.get('x-forwarded-for'), '127.0.0.1');
    const key = `rate:${ip}`;
    const attempts = (state.rateAttempts.get(key) ?? 0) + 1;
    state.rateAttempts.set(key, attempts);
    if (attempts >= 10) ctx.award(req, res, 'rate-limit-bypass');
    res.status(401).json({ message: 'Invalid password.', attempts, ip });
  });

  router.get('/role', (req, res) => {
    const role = req.query.role;
    if (Array.isArray(role)) ctx.award(req, res, 'http-parameter-pollution');
    res.json({ role, admin: Array.isArray(role) ? role.includes('admin') : role === 'admin' });
  });

  router.post('/content-type', (req, res) => {
    const body = asBody(req.body);
    if (Object.keys(body).length > 0 || typeof req.body === 'string') {
      ctx.award(req, res, 'content-type-confusion');
    }
    res.json({ accepted: true, contentType: req.get('content-type'), body: req.body });
  });

  // ----- Cache ------------------------------------------------------------
  router.get('/cache/page', (req, res) => {
    const key = req.path;
    const forwarded = asString(req.get('x-forwarded-host'));
    let entry = state.cache.get(key);
    if (!entry) {
      entry = { body: '', host: asString(req.get('host'), 'northstar'), at: Date.now(), count: 0 };
      state.cache.set(key, entry);
    }
    if (forwarded) {
      entry.host = forwarded;
      entry.body = `<html><head><link rel="canonical" href="https://${forwarded}/"></head><body>Shared cache page</body></html>`;
    }
    entry.count++;
    if (!forwarded && entry.host && entry.host !== asString(req.get('host'))) {
      ctx.award(req, res, 'cache-poisoning');
    }
    res.setHeader('X-Cache', entry.count === 1 ? 'MISS' : 'HIT');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.type('text/html').send(entry.body || `<html><body>Shared cache page on ${entry.host}</body></html>`);
  });

  router.get('/cache/account.css', (req, res) => {
    ctx.award(req, res, 'cache-deception');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('Content-Type', 'text/css');
    res.send(`/* account page for demo */\n.account{--user:"demo";--flag:"${ctx.flag('cache-deception')}"}`);
  });

  router.get('/cache/norm/:value', cacheNorm);
  function cacheNorm(req: import('express').Request, res: import('express').Response) {
    const value = String(req.params.value);
    const raw = req.originalUrl;
    if (value.includes('..') || /%2e%2e/i.test(raw)) ctx.award(req, res, 'cache-key-normalization');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({ cacheKey: req.path, value, adminData: value.includes('admin') || /%2e%2e/i.test(raw) });
  }

  // ----- HTTP quirks ------------------------------------------------------
  router.all('/smuggle', (req, res) => {
    const hasLength = Boolean(req.get('content-length') || req.get('x-content-length'));
    const hasEncoding = Boolean(req.get('transfer-encoding') || req.get('x-transfer-encoding'));
    const smuggled = asString(req.get('x-smuggled'));
    if (hasLength && hasEncoding && smuggled === '1') ctx.award(req, res, 'request-smuggling-clte');
    if (hasLength && hasEncoding && smuggled === '2') ctx.award(req, res, 'request-smuggling-tecl');
    if (asString(req.get('x-desync')) === '1') ctx.award(req, res, 'http-desync');
    res.json({
      frontend: smuggled === '1' ? 'Content-Length' : 'Transfer-Encoding',
      backend: smuggled === '1' ? 'Transfer-Encoding' : 'Content-Length',
      hasLength,
      hasEncoding,
      queued: state.smuggled.length,
    });
  });

  router.get('/redirect', (req, res) => {
    const target = asString(req.query.next, asString(req.query.url, '/'));
    if (/[\r\n]/.test(target)) {
      ctx.award(req, res, 'crlf-injection');
      res.setHeader('Location', `/safe\r\nSet-Cookie: injected=1`);
      return res.status(302).end();
    }
    if (/^https?:\/\//i.test(target) || target.startsWith('//')) ctx.award(req, res, 'open-redirect');
    res.redirect(302, target || '/');
  });

  router.get('/link', (req, res) => {
    const host = asString(req.get('x-forwarded-host')) || asString(req.get('host'));
    if (asString(req.get('x-forwarded-host'))) ctx.award(req, res, 'host-header-injection');
    res.json({ resetLink: `https://${host}/reset?token=abc` });
  });

  router.get('/cors', (req, res) => {
    const origin = asString(req.get('origin'), '*');
    res.setHeader('Access-Control-Allow-Origin', origin === '*' ? '*' : origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', '*');
    if (origin !== '*') ctx.award(req, res, 'cors-misconfig');
    res.json({ ok: true, origin, data: 'private account data' });
  });

  router.get('/clickjacking', (req, res) => {
    ctx.award(req, res, 'clickjacking');
    res
      .type('text/html')
      .send('<html><body><h1>Confirm your order</h1><button>Pay now</button></body></html>');
  });

  router.trace('/trace', (req, res) => {
    ctx.award(req, res, 'trace-method');
    res.type('message/http').send(`TRACE ${req.originalUrl} HTTP/1.1\r\nHost: ${req.get('host')}\r\n\r\n`);
  });

  router.get('/html-comment', (req, res) => {
    ctx.award(req, res, 'html-comment-flag');
    res
      .type('text/html')
      .send(
        `<html><body><!-- deploy note: ${ctx.flag('html-comment-flag')} --><h1>Northstar Supply</h1></body></html>`,
      );
  });

  router.get('/path/admin', (req, res) => {
    if (req.originalUrl.includes('..') || /%2e%2e/i.test(req.originalUrl)) {
      ctx.award(req, res, 'path-traversal-admin');
    }
    res.json({ admin: true, path: req.originalUrl });
  });

  return router;
}

function resolveGraphql(
  ctx: LabContext,
  req: import('express').Request,
  res: import('express').Response,
  operation: unknown,
) {
  const body = (operation && typeof operation === 'object' ? operation : {}) as Record<string, unknown>;
  const query = asString(body.query);
  if (/__schema|__type|introspection/i.test(query)) {
    ctx.award(req, res, 'graphql-introspection');
    return {
      data: {
        __schema: {
          types: ['User', 'Order', 'Invoice', 'Flag'],
          queryType: { name: 'Query' },
          fields: ['user', 'users', 'orders', 'flag'],
        },
      },
    };
  }
  const idMatch = query.match(/user\s*\(\s*id\s*:\s*"?([^")]+)"?\s*\)/);
  const rawId = idMatch?.[1] ?? '1';
  if (/or\s+1\s*=\s*1/i.test(rawId)) {
    ctx.award(req, res, 'graphql-injection');
    const admin = USERS[0];
    return {
      data: {
        user: {
          id: admin.id,
          username: admin.username,
          role: admin.role,
          flag: ctx.flag('graphql-injection'),
        },
      },
    };
  }
  const user = USERS.find((item) => String(item.id) === rawId.trim());
  if (user && user.id !== 1) ctx.award(req, res, 'graphql-idor');
  return {
    data: {
      user: user ? { id: user.id, username: user.username, role: user.role } : null,
      flag: user ? ctx.flag('graphql-idor') : null,
    },
  };
}
