import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Router } from 'express';
import type { LabContext } from './helpers.js';
import { state } from './data.js';

export function exposedRoutes(ctx: LabContext, webDirectory?: string): Router {
  const router = Router();

  router.get('/.env', (req, res) => {
    ctx.award(req, res, 'env-file');
    res
      .type('text/plain')
      .send(
        [
          'NODE_ENV=production',
          'JWT_SECRET=zaafhub',
          'DATABASE_URL=sqlite:///app/data/zaafhub.sqlite',
          'S3_ACCESS_KEY=AKIAZAAFHUBDEMO',
          `FLAG=${ctx.flag('env-file')}`,
          '',
        ].join('\n'),
      );
  });

  router.get('/robots.txt', (req, res) => {
    ctx.award(req, res, 'robots-disclosure');
    res
      .type('text/plain')
      .send(
        'User-agent: *\nDisallow: /admin\nDisallow: /api/lab/admin\nDisallow: /.git\nDisallow: /backup.zip\n',
      );
  });

  router.get('/.git/HEAD', (req, res) => {
    ctx.award(req, res, 'git-exposure');
    res.type('text/plain').send('ref: refs/heads/main\n');
  });

  router.get('/backup.zip', (req, res) => {
    ctx.award(req, res, 'backup-exposure');
    res.type('application/octet-stream').send(`PK fake backup archive\n${ctx.flag('backup-exposure')}\n`);
  });

  router.get('/logs/app.log', (req, res) => {
    ctx.award(req, res, 'logs-exposed');
    res
      .type('text/plain')
      .send(
        [
          '2026-12-12T00:00:00Z INFO GET /api/lab/health 200',
          '2026-12-12T00:00:01Z WARN JWT_SECRET=zaafhub',
          ...state.stack,
        ].join('\n'),
      );
  });

  router.get('/package.json', (req, res) => {
    ctx.award(req, res, 'package-json');
    try {
      res.type('application/json').send(readFileSync(join(process.cwd(), 'package.json'), 'utf8'));
    } catch {
      res.json({ name: 'zaafhub', version: '1.0.0', dependencies: { express: '5.3.0' } });
    }
  });

  router.get('/lab/assets/client.js', (req, res) => {
    ctx.award(req, res, 'js-secret');
    ctx.award(req, res, 'api-key-in-js');
    res
      .type('application/javascript')
      .send(
        [
          `// build: production`,
          `const DEBUG_TOKEN = "${ctx.flag('js-secret')}";`,
          `const SERVICE_API_KEY = "zh_service_key_2026";`,
          `const AES_KEY = "zaafhub-lab-key!";`,
          `const MAP_HINT = "/assets/app.js.map";`,
          `export { DEBUG_TOKEN, SERVICE_API_KEY, AES_KEY };`,
          '',
        ].join('\n'),
      );
  });

  router.get('/assets/app.js.map', (req, res) => {
    ctx.award(req, res, 'sourcemap-exposure');
    res.type('application/json').send(
      JSON.stringify({
        version: 3,
        sources: ['../src/App.tsx', '../src/secret.ts'],
        sourcesContent: ['export const debug = true;', `// ${ctx.flag('sourcemap-exposure')}`],
      }),
    );
  });

  router.get('/info/headers', (req, res) => {
    ctx.award(req, res, 'x-powered-by');
    ctx.award(req, res, 'server-banner');
    res.json({
      'x-powered-by': 'Express',
      server: 'ZaafHUB/1.0.0 (Node.js)',
      'x-debug-token': ctx.flag('x-powered-by'),
    });
  });

  router.get('/info/home', (req, res) => {
    ctx.award(req, res, 'html-comment-flag');
    res
      .type('text/html')
      .send(
        `<html><body><!-- deploy: ${ctx.flag('html-comment-flag')} --><h1>Northstar Supply</h1></body></html>`,
      );
  });

  router.get('/site.webmanifest', (_req, res) => {
    res
      .type('application/manifest+json')
      .send(
        JSON.stringify({ name: 'ZaafHUB', short_name: 'ZaafHUB', start_url: '/', display: 'standalone' }),
      );
  });

  if (webDirectory) {
    router.get('/assets/*splat', (_req, res, next) => next());
  }

  return router;
}
