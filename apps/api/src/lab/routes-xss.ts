import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Router } from 'express';
import { asBody, asString, type LabContext } from './helpers.js';
import { newId, REVIEWS, state } from './data.js';

export function xssRoutes(ctx: LabContext): Router {
  const router = Router();

  router.get('/xss/reflect', (req, res) => {
    const name = asString(req.query.name, 'friend');
    if (/<script|onerror|onload|javascript:/i.test(name)) ctx.award(req, res, 'xss-reflected');
    res.type('text/html').send(`<h1>Hello ${name}</h1><p>Welcome to Northstar Supply.</p>`);
  });

  router.get('/xss/comments', (_req, res) => {
    res.json({ reviews: REVIEWS, comments: state.comments });
  });
  router.post('/xss/comments', (req, res) => {
    const body = asBody(req.body);
    const author = asString(body.author, 'anonymous');
    const reviewBody = asString(body.body);
    state.comments.unshift({
      id: `c-${Math.random().toString(16).slice(2)}`,
      author,
      body: reviewBody,
      at: Date.now(),
    });
    if (/<script|onerror|onload|svg/i.test(reviewBody)) {
      ctx.award(req, res, 'xss-stored');
      if (/mxss|beacon/i.test(reviewBody)) ctx.award(req, res, 'xss-mxss');
    }
    res.status(201).json({ comments: state.comments });
  });

  router.post('/xss/reviews', (req, res) => {
    const body = asBody(req.body);
    const reviewBody = asString(body.body);
    const format = body.format === 'markdown' ? 'markdown' : 'html';
    const review = {
      id: `r-${Math.random().toString(16).slice(2)}`,
      author: asString(body.author, 'anonymous'),
      body: reviewBody,
      product: Number(body.product ?? 1),
      at: Date.now(),
      format,
    };
    REVIEWS.unshift(review as (typeof REVIEWS)[number]);
    if (format === 'html' && /<script|onerror|onload|iframe|svg/i.test(reviewBody)) {
      ctx.award(req, res, 'xss-stored');
    }
    if (format === 'markdown' && (/<[a-z]/i.test(reviewBody) || /javascript:/i.test(reviewBody))) {
      ctx.award(req, res, 'xss-markdown');
    }
    if (/mxss|beacon/i.test(reviewBody)) ctx.award(req, res, 'xss-mxss');
    res.status(201).json({ review });
  });

  router.get('/xss/attribute', (req, res) => {
    const cls = asString(req.query.cls, 'card');
    if (/["'`>]|onmouseover|onerror/i.test(cls)) ctx.award(req, res, 'xss-attribute');
    res.type('text/html').send(`<div class="${cls}">Featured product</div>`);
  });

  router.post('/xss/dom-beacon', (req, res) => {
    const body = asBody(req.body);
    ctx.award(req, res, 'xss-dom');
    res.json({ ok: true, payload: body.payload ?? null, sink: 'innerHTML' });
  });

  router.get('/xss/filter', (req, res) => {
    const input = asString(req.query.q, '');
    const filtered = input.replace(/<script>/i, '');
    if (/<scr<script>ipt>/i.test(input) || (filtered.match(/<script/gi) ?? []).length > 0) {
      ctx.award(req, res, 'xss-filter-bypass');
    }
    res.type('text/html').send(`<div id="result">${filtered}</div>`);
  });

  router.get('/xss/markdown/render', (req, res) => {
    const input = asString(req.query.text, '');
    const html = input
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    if (/javascript:|<[a-z]/i.test(input)) ctx.award(req, res, 'xss-markdown');
    res.type('text/html').send(html);
  });

  router.post('/upload/svg', (req, res) => {
    const body = asBody(req.body);
    const name = asString(body.name, `avatar-${Date.now()}.svg`);
    const content = asString(body.content, '<svg></svg>');
    writeFileSync(join(ctx.uploadRoot, name.replace(/[/\\]/g, '_')), content);
    if (/<script|onload|onerror|javascript:/i.test(content)) {
      ctx.award(req, res, 'xss-svg-upload');
    }
    res.status(201).json({ url: `/api/lab/uploads/${encodeURIComponent(name)}`, name });
  });

  router.get('/xss/header', (req, res) => {
    const lang = asString(req.query.lang, 'en');
    if (/<script|onerror/i.test(lang)) ctx.award(req, res, 'xss-header');
    res.setHeader('X-Language', lang);
    res.json({ language: lang, header: 'X-Language' });
  });

  router.get('/xss/jsonp', (req, res) => {
    const callback = asString(req.query.callback, 'callback');
    if (!/^[a-z_$][\w$]*$/i.test(callback)) ctx.award(req, res, 'xss-jsonp');
    res.type('application/javascript').send(`${callback}({"ok":true,"flag":"${ctx.flag('xss-jsonp')}"});`);
  });

  router.get('/xss/csp', (req, res) => {
    const payload = asString(req.query.payload, '<img src=x onerror=alert(1)>');
    if (/on\w+\s*=|javascript:/i.test(payload)) ctx.award(req, res, 'xss-csp-bypass');
    res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline'; img-src * data:");
    res.type('text/html').send(`<h1>CSP playground</h1><div id="sink">${payload}</div>`);
  });

  router.get('/xss/mxss', (req, res) => {
    ctx.award(req, res, 'xss-mxss');
    res.json({ ok: true, bot: 'moderator', url: req.originalUrl });
  });

  router.post('/xss/beacon', (req, res) => {
    const body = asBody(req.body);
    const cookie = asString(body.cookie) || asString(req.query.cookie);
    if (/ZAF\{|zh_flag|document\.cookie/i.test(cookie)) ctx.award(req, res, 'xss-cookie-theft');
    res.json({ ok: true, received: cookie });
  });

  router.get('/xss/waf', (req, res) => {
    const input = asString(req.query.q, '');
    const blocked = /script|alert/i.test(input);
    if (!blocked && /<svg|onload|onerror|confirm/i.test(input)) ctx.award(req, res, 'xss-waf-bypass');
    res
      .type('text/html')
      .send(
        blocked ? '<p>Blocked by WAF: the words script and alert are forbidden.</p>' : `<div>${input}</div>`,
      );
  });

  router.get('/uploads', (req, res) => {
    const files = existsSync(ctx.uploadRoot) ? readdirSync(ctx.uploadRoot) : [];
    ctx.award(req, res, 'directory-listing');
    res.json({ files });
  });

  return router;
}
