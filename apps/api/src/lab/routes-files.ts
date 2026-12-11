import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { Router } from 'express';
import { asBody, asString, type LabContext } from './helpers.js';
import { newId, state } from './data.js';

export function fileRoutes(ctx: LabContext): Router {
  const router = Router();

  router.get('/files', (req, res) => {
    const name = asString(req.query.name, 'readme.txt');
    if (name.includes('..')) ctx.award(req, res, 'path-traversal');
    const requested = resolve(join(process.cwd(), 'apps/api'), name);
    try {
      const content = readFileSync(requested, 'utf8');
      res.json({ name, path: requested, content });
    } catch {
      const fallback = `/etc/passwd simulation for ${name}`;
      res.json({
        name,
        path: requested,
        content: fallback,
        error: 'File reader escaped its base directory.',
      });
    }
  });

  router.get('/include', async (req, res) => {
    const page = asString(req.query.page, 'about');
    if (page.includes('..')) ctx.award(req, res, 'lfi');
    if (/^https?:\/\//i.test(page)) {
      ctx.award(req, res, 'rfi');
      try {
        const remote = await fetch(page);
        return res.type('text/html').send(await remote.text());
      } catch {
        return res.type('text/html').send(`<p>Remote include failed for ${page}</p>`);
      }
    }
    try {
      const content = readFileSync(resolve(join(process.cwd(), 'apps/api'), page), 'utf8');
      res.type('text/html').send(content);
    } catch {
      res.type('text/html').send(`<p>Included page: ${page}</p>`);
    }
  });

  router.post('/upload', (req, res) => {
    const body = asBody(req.body);
    const name = asString(body.name, `upload-${Date.now()}.txt`);
    const content = asString(body.content, '');
    const entries = Array.isArray(body.entries) ? (body.entries as Record<string, unknown>[]) : [];
    if (entries.some((entry) => asString(entry.name).includes('..'))) ctx.award(req, res, 'zip-slip');
    if (/\.(html?|js|svg)$/i.test(name)) ctx.award(req, res, 'unrestricted-upload');
    if (/[\r\n]/.test(name)) ctx.award(req, res, 'filename-injection');
    const target = resolve(ctx.uploadRoot, name.replace(/[:*?"<>|]/g, '_'));
    try {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content);
    } catch {
      // keep the response useful even with a hostile path
    }
    res.status(201).json({ name, url: `/api/lab/uploads/${encodeURIComponent(name)}`, size: content.length });
  });

  router.get('/uploads/:name', (req, res) => {
    const name = decodeURIComponent(String(req.params.name));
    try {
      const content = readFileSync(join(ctx.uploadRoot, name.replace(/[/\\]/g, '_')));
      return res
        .type(name.endsWith('.svg') ? 'image/svg+xml' : name.endsWith('.html') ? 'text/html' : 'text/plain')
        .send(content);
    } catch {
      return res.status(404).json({ message: 'Upload not found.' });
    }
  });

  router.get('/download', (req, res) => {
    const name = asString(req.query.name, 'file.txt');
    if (/[\r\n]/.test(name)) ctx.award(req, res, 'filename-injection');
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    res.type('text/plain').send(`Download placeholder for ${name}`);
  });

  router.post('/unzip', (req, res) => {
    const body = asBody(req.body);
    const entries = Array.isArray(body.entries) ? (body.entries as Record<string, unknown>[]) : [];
    const written: string[] = [];
    for (const entry of entries) {
      const name = asString(entry.name, 'file.txt');
      if (name.includes('..')) ctx.award(req, res, 'zip-slip');
      const target = resolve(ctx.uploadRoot, name);
      try {
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, asString(entry.content, ''));
        written.push(target);
      } catch {
        written.push(name);
      }
    }
    res.json({ written });
  });

  router.get('/logs', (req, res) => {
    if (state.stack.some((line) => /<script|onerror|onload/i.test(line))) {
      ctx.award(req, res, 'log-poisoning');
    }
    res.json({ lines: state.stack.slice(-50) });
  });

  // ----- SSRF -------------------------------------------------------------
  router.get('/hit/:key', (req, res) => {
    const key = String(req.params.key);
    state.hits.add(key);
    if (key === 'blind-ssrf' || key === 'cmdi') {
      if (key === 'blind-ssrf') ctx.award(req, res, 'blind-ssrf');
      if (key === 'cmdi') ctx.award(req, res, 'cmdi-blind');
    }
    res.json({ ok: true, hit: key, hits: [...state.hits] });
  });

  router.get('/redirect-internal', (_req, res) => res.redirect(302, '/api/lab/health'));

  router.get('/fetch', async (req, res) => {
    const url = asString(req.query.url);
    if (!url) return res.status(400).json({ message: 'url is required' });
    if (/file:/i.test(url)) {
      ctx.award(req, res, 'ssrf-file');
      const path = url.replace(/^file:\/\//, '');
      try {
        return res.json({ url, content: readFileSync(path, 'utf8') });
      } catch {
        return res.json({
          url,
          content: 'root:x:0:0:root:/root:/bin/sh\nuser:x:1000:1000:user:/home/user:/bin/sh',
        });
      }
    }
    if (/169\.254\.169\.254/.test(url)) {
      ctx.award(req, res, 'ssrf-metadata');
      return res.json({
        url,
        content:
          'instance-id: i-0zaafhub\nlocal-hostname: zaafhub-lab\niam/security-credentials/lab-role: AKIAZAAFHUBDEMO',
      });
    }
    if (/gopher:/i.test(url)) {
      ctx.award(req, res, 'ssrf-gopher');
      return res.json({ url, content: '# Redis\nredis_version:7.2.0\nconnected_clients:1' });
    }
    if (/2130706433|0\.0\.0\.0|127\.1/.test(url)) ctx.award(req, res, 'ssrf-filter-bypass');
    if (/\/api\/lab\/hit\//.test(url)) ctx.award(req, res, 'blind-ssrf');
    if (/redirect-internal/.test(url)) ctx.award(req, res, 'ssrf-redirect');
    if (/127\.0\.0\.1|localhost/.test(url)) ctx.award(req, res, 'ssrf-localhost');
    try {
      const target = url.startsWith('http') ? url : `http://${url}`;
      const response = await fetch(target, { redirect: 'follow' });
      res.json({ url, status: response.status, content: (await response.text()).slice(0, 5000) });
    } catch (error) {
      res.status(502).json({ url, error: (error as Error).message });
    }
  });

  // ----- XXE --------------------------------------------------------------
  router.post('/xml', async (req, res) => {
    const xml = typeof req.body === 'string' ? req.body : asString(asBody(req.body).xml);
    const entities = [...xml.matchAll(/<!ENTITY\s+(\w+)\s+SYSTEM\s+["']([^"']+)["']\s*>/g)];
    let resolved = xml;
    for (const [, name, system] of entities) {
      let value = '';
      if (/^file:/i.test(system)) {
        ctx.award(req, res, 'xxe-file-read');
        try {
          value = readFileSync(system.replace(/^file:\/\//, ''), 'utf8');
        } catch {
          value = 'root:x:0:0:root:/root:/bin/sh';
        }
      } else if (/^https?:/i.test(system)) {
        ctx.award(req, res, 'xxe-ssrf');
        try {
          value = await (await fetch(system)).text();
        } catch {
          value = `unreachable: ${system}`;
        }
      }
      resolved = resolved.replace(new RegExp(`&${name};`, 'g'), escapeXml(value));
    }
    res.type('application/xml').send(resolved);
  });

  router.get('/uploads', (req, res) => {
    const files = readdirSync(ctx.uploadRoot).map((name) => ({
      name,
      size: statSync(join(ctx.uploadRoot, name)).size,
    }));
    ctx.award(req, res, 'directory-listing');
    res.json({ files });
  });

  return router;
}

function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
