import { readFileSync } from 'node:fs';
import { Router } from 'express';
import {
  asBody,
  asString,
  base64url,
  cookieValue,
  playerId,
  signJwt,
  verifyJwt,
  type LabContext,
} from './helpers.js';
import { findUser, state, USERS, type User } from './data.js';

export function metaAuthRoutes(ctx: LabContext): Router {
  const router = Router();
  const { engine } = ctx;

  router.use((req, _res, next) => {
    let decoded = req.originalUrl;
    try {
      decoded = decodeURIComponent(req.originalUrl);
    } catch {
      /* keep raw */
    }
    if (decoded.includes('<script') || decoded.includes('onerror')) {
      state.stack.push(`${new Date().toISOString()} ${req.method} ${decoded}`);
    }
    next();
  });

  // ----- Meta -------------------------------------------------------------
  router.get('/catalog', (req, res) => {
    const progress = engine.progress(playerId(engine, req, res));
    res.json({
      challenges: engine.catalog().map((challenge) => ({
        ...challenge,
        solved: progress.solved.includes(challenge.id),
      })),
      progress,
    });
  });
  router.get('/progress', (req, res) => res.json(engine.progress(playerId(engine, req, res))));
  router.get('/scoreboard', (_req, res) =>
    res.json({ players: engine.scoreboard(), events: engine.recentEvents() }),
  );
  router.get('/events', (_req, res) => res.json({ events: engine.recentEvents(50) }));
  router.post('/reset', (req, res) => {
    engine.reset(playerId(engine, req, res));
    res.json({ ok: true });
  });
  router.post('/challenges/:id/flag', (req, res) => {
    const body = asBody(req.body);
    const result = engine.submitFlag(playerId(engine, req, res), String(req.params.id), asString(body.flag));
    res.status(result.ok ? 200 : 400).json(result);
  });

  router.get('/health', (req, res) => {
    ctx.award(req, res, 'internal-ip');
    res.json({
      status: 'UP',
      hostname: 'zaafhub-lab',
      ip: '10.0.42.7',
      interfaces: { eth0: ['10.0.42.7/24', 'fe80::42:7'], lo: ['127.0.0.1/8'] },
      uptime: process.uptime(),
    });
  });
  router.get('/debug', (req, res) => {
    ctx.award(req, res, 'debug-endpoint');
    res.json({
      env: {
        NODE_ENV: 'production',
        DATABASE_URL: 'sqlite:///app/data/zaafhub.sqlite',
        JWT_SECRET: 'zaafhub',
      },
      routes: ['/api/lab/admin/panel', '/api/lab/v2/admin', '/.git/HEAD'],
      flag: ctx.flag('debug-endpoint'),
    });
  });
  router.get('/actuator/env', (req, res) => {
    ctx.award(req, res, 'actuator-env');
    res.json({
      activeProfiles: ['prod'],
      propertySources: [
        {
          name: 'systemEnvironment',
          properties: { ZH_JWT_SECRET: 'zaafhub', ZH_FLAG: ctx.flag('actuator-env') },
        },
      ],
    });
  });
  router.get('/boom', (_req, _res, next) => next(new Error('Unhandled demo failure at /api/lab/boom')));
  router.get('/swagger.json', (req, res) => {
    ctx.award(req, res, 'swagger-exposure');
    res.json({
      openapi: '3.0.0',
      info: { title: 'ZaafHUB internal API', version: '1.0.0' },
      paths: {
        '/api/lab/admin/panel': { get: { summary: 'Admin panel (unlinked)' } },
        '/api/lab/orders/{id}': { get: { summary: 'Order by id (IDOR)' } },
        '/api/lab/v2/admin': { get: { summary: 'Admin without auth' } },
      },
    });
  });

  // ----- Authentication ---------------------------------------------------
  router.post('/auth/login', (req, res) => {
    const body = asBody(req.body);
    const username = asString(body.username);
    const password = asString(body.password);
    const pid = playerId(engine, req, res);
    const attemptKey = `${pid}:${username}`;
    ctx.engine.player(pid);
    const attempts = (req.app.get('zhAttempts') as Map<string, number>) ?? new Map<string, number>();
    req.app.set('zhAttempts', attempts);
    attempts.set(attemptKey, (attempts.get(attemptKey) ?? 0) + 1);
    const playerAttempts = (attempts.get(`${pid}:*`) ?? 0) + 1;
    attempts.set(`${pid}:*`, playerAttempts);
    if (playerAttempts >= 10) ctx.award(req, res, 'no-rate-limit');

    const injected = /'|\bor\b|--/i.test(username) && !/^[a-z0-9]+$/i.test(username);
    const query = `SELECT * FROM users WHERE username='${username}' AND password='${password}'`;
    let user: User | undefined;
    try {
      user = ctx.db.all<User>(query)[0];
    } catch (error) {
      return res.status(500).json({ message: (error as Error).message, query });
    }
    if (injected && user) ctx.award(req, res, 'sqli-login-bypass');
    if (!user) {
      const known = Boolean(ctx.db.all(`SELECT id FROM users WHERE username='${username}'`)[0]);
      res.status(401).json({
        message: known ? 'Wrong password for this account.' : 'No account with that username.',
        query,
      });
      if (known) ctx.award(req, res, 'user-enumeration');
      return;
    }
    if (user.username === 'admin' && password === 'admin') ctx.award(req, res, 'default-credentials');
    if (user.username === 'demo' && password === 'password123') ctx.award(req, res, 'weak-password');
    const suppliedSid = asString(body.sid);
    const sid = suppliedSid || `sid_${Math.random().toString(16).slice(2)}`;
    if (suppliedSid) ctx.award(req, res, 'session-fixation');
    res.setHeader('Set-Cookie', [
      `sid=${sid}; Path=/; SameSite=Lax`,
      `remember=${base64url(`${user.username}:${user.role}`)}; Path=/`,
    ]);
    ctx.award(req, res, 'cookie-no-httponly');
    res.json({
      token: signJwt({ sub: user.id, username: user.username, role: user.role }),
      sid,
      user: { id: user.id, username: user.username, role: user.role },
    });
  });

  router.post('/auth/register', (req, res) => {
    const body = asBody(req.body);
    const username = asString(body.username);
    const password = asString(body.password);
    if (!username) return res.status(400).json({ message: 'Username is required.' });
    if (password.length <= 1) ctx.award(req, res, 'password-policy');
    const user: User = {
      id: USERS.length + 1,
      username,
      password,
      role: body.role === 'admin' ? 'admin' : 'user',
      email: asString(body.email, `${username}@zaafhub.local`),
      nickname: asString(body.nickname, username),
      tenant: asString(body.tenant, 'northstar'),
    };
    if (body.role === 'admin' || body.isAdmin === true) ctx.award(req, res, 'mass-assignment-role');
    USERS.push(user);
    ctx.db.addUser(user);
    res.status(201).json({
      user: { id: user.id, username: user.username, role: user.role, nickname: user.nickname },
    });
  });

  router.get('/auth/me', (req, res) => {
    const token = asString(req.get('authorization')).replace(/^Bearer\s+/i, '');
    const remember = cookieValue(req, 'remember');
    if (remember) {
      try {
        const [username, role] = Buffer.from(remember, 'base64').toString('utf8').split(':');
        if (username === 'admin' && role === 'admin') {
          ctx.award(req, res, 'remember-me-forgery');
          return res.json({ user: { username, role }, source: 'remember-me' });
        }
      } catch {
        // fall through to bearer tokens
      }
    }
    const verified = token ? verifyJwt(token) : undefined;
    if (verified?.valid) return res.json({ user: verified.payload, source: 'jwt' });
    res.status(401).json({ message: 'Not signed in.' });
  });

  router.get('/auth/logout', (req, res) => {
    ctx.award(req, res, 'logout-csrf');
    res.setHeader('Set-Cookie', 'sid=; Path=/; Max-Age=0');
    res.json({ ok: true });
  });

  router.post('/auth/reset/request', (req, res) => {
    const body = asBody(req.body);
    const username = asString(body.username, 'demo');
    const host = asString(req.get('x-forwarded-host')) || asString(req.get('host'));
    if (asString(req.get('x-forwarded-host'))) ctx.award(req, res, 'reset-host-header');
    const token = base64url(`${username}:${Math.floor(Date.now() / 60000)}`);
    ctx.engine.player(playerId(engine, req, res));
    ctx.mail.unshift({
      id: `mail_${Math.random().toString(16).slice(2)}`,
      to: `${username}@zaafhub.local`,
      subject: 'Reset your ZaafHUB password',
      body: `Reset link: http://${host}/#/reset?token=${token}`,
      at: Date.now(),
    });
    res.json({
      message: 'If the account exists a reset link was sent.',
      link: `http://${host}/#/reset?token=${token}`,
    });
  });
  router.get('/mail', (_req, res) => res.json({ mail: ctx.mail.slice(0, 20) }));

  router.post('/auth/reset/complete', (req, res) => {
    const body = asBody(req.body);
    const token = asString(body.token);
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const [username, minute] = decoded.split(':');
    const record = username ? findUser(username) : undefined;
    if (!record || !minute || Math.abs(Number(minute) - Math.floor(Date.now() / 60000)) > 10) {
      return res.status(400).json({ message: 'Invalid reset token.' });
    }
    record.password = asString(body.password, 'reset123');
    ctx.award(req, res, 'predictable-reset-token');
    res.json({ ok: true, username });
  });

  router.post('/auth/2fa', (req, res) => {
    const body = asBody(req.body);
    if (asString(body.code) === '000000') {
      ctx.award(req, res, '2fa-bypass');
      return res.json({ ok: true, session: `2fa_${Date.now()}` });
    }
    res.status(401).json({ message: 'Invalid authenticator code.' });
  });

  router.get('/oauth/authorize', (req, res) => {
    const redirect = asString(req.query.redirect_uri, '/');
    if (!redirect.startsWith('/')) ctx.award(req, res, 'oauth-open-redirect');
    res.redirect(302, redirect);
  });
  router.get('/oauth/callback', (req, res) => {
    if (!req.query.state) ctx.award(req, res, 'oauth-state-missing');
    res.json({ ok: true, code: req.query.code ?? 'demo', token: signJwt({ sub: 2, role: 'user' }) });
  });

  router.get('/jwt/token', (_req, res) => {
    res.json({ token: signJwt({ sub: 2, username: 'demo', role: 'user' }) });
  });
  router.get('/jwt/profile', (req, res) => {
    const token = asString(req.query.token) || asString(req.get('authorization')).replace(/^Bearer\s+/i, '');
    const [rawHeader] = token.split('.');
    let header: Record<string, unknown> = {};
    try {
      header = JSON.parse(Buffer.from(rawHeader ?? '', 'base64url').toString('utf8')) as Record<
        string,
        unknown
      >;
    } catch {
      // ignore malformed header
    }
    let secret = 'zaafhub';
    if (asString(header.kid).includes('/') || asString(header.kid).includes('..')) {
      const path = asString(header.kid);
      try {
        secret = path.startsWith('/') ? readFileSync(path, 'utf8').trim() : '';
      } catch {
        secret = '';
      }
    }
    const verified = verifyJwt(token, secret);
    if (!verified?.valid) return res.status(401).json({ message: 'Invalid token.' });
    if (verified.mode === 'none' && verified.payload.role === 'admin') ctx.award(req, res, 'jwt-none');
    if (verified.mode === 'hs256' && verified.payload.role === 'admin' && secret === 'zaafhub') {
      ctx.award(req, res, 'jwt-weak-secret');
    }
    if (asString(header.kid).includes('/') && verified.payload.role === 'admin') {
      ctx.award(req, res, 'jwt-kid-traversal');
    }
    res.json({ header: verified.header, payload: verified.payload });
  });

  return router;
}
