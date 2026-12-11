import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Router } from 'express';
import { asBody, asString, unsafeMerge, type LabContext } from './helpers.js';
import { base64url, md5, MOBILE_LOGS, state, USERS } from './data.js';

const AES_KEY = Buffer.from('zaafhub-lab-key!');

function encryptEcb(value: string) {
  const cipher = createCipheriv('aes-128-ecb', AES_KEY, null);
  cipher.setAutoPadding(true);
  return Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]).toString('base64');
}

function decryptEcb(value: string) {
  const decipher = createDecipheriv('aes-128-ecb', AES_KEY, null);
  return Buffer.concat([decipher.update(Buffer.from(value, 'base64')), decipher.final()]).toString('utf8');
}

function xorHex(value: string, key = 0x42) {
  return Buffer.from([...Buffer.from(value, 'utf8')].map((byte) => byte ^ key)).toString('hex');
}

let couponState = 48271;
function nextCoupon() {
  couponState = (couponState * 48271) % 2147483647;
  return `ZAF-${couponState.toString(36).toUpperCase()}`;
}

export function cryptoClientRoutes(ctx: LabContext): Router {
  const router = Router();

  // ----- Cryptography -----------------------------------------------------
  router.get('/crypto/users', (req, res) => {
    ctx.award(req, res, 'weak-hash-md5');
    res.json({
      users: USERS.map((user) => ({
        username: user.username,
        passwordHash: md5(user.password),
        algorithm: 'md5-unsalted',
      })),
      hint: 'Compare with a public MD5 database.',
    });
  });

  router.get('/crypto/encrypt', (req, res) => {
    const data = asString(req.query.data, 'zaafhub');
    const ciphertext = encryptEcb(data);
    const raw = Buffer.from(ciphertext, 'base64');
    const blocks: string[] = [];
    for (let offset = 0; offset + 16 <= raw.length; offset += 16) {
      blocks.push(raw.subarray(offset, offset + 16).toString('hex'));
    }
    if (data.length >= 32 && new Set(blocks).size < blocks.length) ctx.award(req, res, 'ecb-pattern');
    res.json({ data, ciphertext, mode: 'AES-128-ECB', blocks });
  });

  router.post('/crypto/otp/verify', (req, res) => {
    const body = asBody(req.body);
    const expected = String(Math.floor(Date.now() / 60000)).slice(-6);
    if (asString(body.code) === expected || asString(body.code) === '000000') {
      ctx.award(req, res, 'predictable-otp');
      return res.json({ ok: true, expected });
    }
    res.status(401).json({ message: 'Invalid OTP.', hint: 'Derive it from the current minute.' });
  });

  router.get('/crypto/coupon/next', (_req, res) => {
    const partner = couponState;
    res.json({
      sample: `ZAF-${partner.toString(36).toUpperCase()}`,
      algorithm: 'lcg',
      seedHint: 'predictable',
    });
  });
  router.get('/crypto/coupon/redeem', (req, res) => {
    const code = asString(req.query.code);
    const expected = nextCoupon();
    if (code === expected) {
      ctx.award(req, res, 'weak-prng');
      return res.json({ ok: true, code, expected, flag: ctx.flag('weak-prng') });
    }
    res.status(400).json({ message: 'Invalid coupon.', sample: expected });
  });

  router.get('/crypto/secret', (req, res) => {
    ctx.award(req, res, 'base64-secret');
    res.json({ secret: Buffer.from(ctx.flag('base64-secret')).toString('base64'), encoding: 'base64' });
  });

  router.get('/crypto/aes', (req, res) => {
    const ciphertext = encryptEcb(ctx.flag('hardcoded-key'));
    const plain = asString(req.query.plain);
    if (plain.includes('ZAF{')) ctx.award(req, res, 'hardcoded-key');
    res.json({ ciphertext, keyHint: 'zaafhub-lab-key!', keyLength: 16 });
  });

  router.get('/crypto/xor', (req, res) => {
    const hex = xorHex(ctx.flag('xor-cipher'));
    const decoded = asString(req.query.decoded);
    if (decoded.includes('ZAF{')) ctx.award(req, res, 'xor-cipher');
    res.json({ ciphertextHex: hex, keyLength: 1 });
  });

  // ----- Deserialization --------------------------------------------------
  router.post('/deserialize/merge', (req, res) => {
    const body = asBody(req.body);
    const target: Record<string, unknown> = {};
    unsafeMerge(target, body);
    const polluted = ({} as Record<string, unknown>).polluted;
    if (polluted || body.__proto__ || body.constructor) ctx.award(req, res, 'prototype-pollution');
    res.json({ merged: target, polluted: polluted ?? null });
  });

  router.post('/deserialize/node', (req, res) => {
    const body = asBody(req.body);
    const raw = asString(body.rce, asString(body.payload));
    let output: unknown = null;
    if (raw.includes('_$$ND_FUNC$$_')) {
      const source = raw.replace('_$$ND_FUNC$$_', '');
      try {
        const fn = new Function(`return (${source});`)();
        output = typeof fn === 'function' ? (fn as () => unknown)() : fn;
      } catch (error) {
        output = (error as Error).message;
      }
      ctx.award(req, res, 'insecure-deserialization');
    }
    res.json({ output, raw });
  });

  router.post('/deserialize/yaml', (req, res) => {
    const body = asBody(req.body);
    const yaml = asString(body.yaml, asString(req.body));
    let output: unknown = yaml;
    const match = yaml.match(/!!js\/function\s+["']?(.+?)["']?$/s);
    if (match) {
      try {
        const fn = new Function(`return (${match[1]});`)();
        output = typeof fn === 'function' ? (fn as () => unknown)() : fn;
      } catch (error) {
        output = (error as Error).message;
      }
      ctx.award(req, res, 'yaml-deserialization');
    }
    res.json({ output });
  });

  router.post('/deserialize/php', (req, res) => {
    const body = asBody(req.body);
    const raw = asString(body.data, asString(req.body));
    let decoded = raw;
    try {
      decoded = Buffer.from(raw, 'base64').toString('utf8');
    } catch {
      // leave the payload as-is
    }
    if (decoded.startsWith('O:')) ctx.award(req, res, 'php-object-injection');
    res.json({ decoded, class: decoded.slice(0, 30) });
  });

  router.post('/deserialize/java', (req, res) => {
    const body = asBody(req.body);
    const raw = asString(body.data, asString(req.body));
    let decoded = raw;
    try {
      decoded = Buffer.from(raw, 'base64').toString('latin1');
    } catch {
      // ignore
    }
    if (decoded.startsWith('rO0AB')) ctx.award(req, res, 'java-deserialization');
    res.json({ magic: decoded.slice(0, 5), bytes: decoded.length });
  });

  router.post('/deserialize/json', (req, res) => {
    const body = asBody(req.body);
    const serialized = JSON.stringify(body);
    if (/constructor|prototype|__proto__/.test(serialized)) ctx.award(req, res, 'json-proto-rce');
    res.json({ accepted: true, prototype: Object.keys(body) });
  });

  // ----- Mobile -----------------------------------------------------------
  router.get('/mobile/config', (req, res) => {
    ctx.award(req, res, 'mobile-hardcoded-secret');
    res.json({
      apiBase: 'https://api.zaafhub.local',
      apiKey: 'zh_mobile_demo_secret',
      firebase: { apiKey: 'AIzaZaafHubDemoKey', project: 'zaafhub-lab' },
      pinning: false,
    });
  });

  router.get('/mobile/deeplink', (req, res) => {
    const url = asString(req.query.url, 'zaafhub://home');
    if (/^https?:|^\/\//.test(url)) ctx.award(req, res, 'mobile-deeplink');
    res.redirect(302, url);
  });

  router.get('/mobile/storage', (req, res) => {
    ctx.award(req, res, 'mobile-insecure-storage');
    res.json({
      sharedPreferences: {
        auth_token: 'zh_mobile_demo_secret',
        user: 'demo',
        biometric_bypass: 'true',
      },
    });
  });

  router.get('/mobile/pinning', (req, res) => {
    if (asString(req.get('x-pinning-bypass')) === '1') ctx.award(req, res, 'mobile-pinning-bypass');
    res.json({
      pinned: false,
      trustedHeader: 'X-Pinning-Bypass: 1',
      flag: ctx.flag('mobile-pinning-bypass'),
    });
  });

  router.get('/mobile/logs', (req, res) => {
    ctx.award(req, res, 'mobile-debug-logs');
    res.json({ logs: MOBILE_LOGS, flag: ctx.flag('mobile-debug-logs') });
  });

  router.get('/mobile/exported', (req, res) => {
    ctx.award(req, res, 'mobile-exported-activity');
    res.json({
      activity: 'com.zaafhub.DebugActivity',
      exported: true,
      flag: ctx.flag('mobile-exported-activity'),
    });
  });

  router.get('/mobile/backup', (req, res) => {
    ctx.award(req, res, 'mobile-backup');
    res.json({
      backup: {
        'shared_prefs/auth.xml': 'token=zh_mobile_demo_secret',
        'databases/orders.db': 'order 1002 alice',
      },
    });
  });

  router.get('/mobile/webview', (req, res) => {
    const html = asString(req.query.html, '<h1>ZaafHUB mobile</h1>');
    if (/<script|onerror|onload|javascript:/i.test(html)) ctx.award(req, res, 'mobile-webview-xss');
    res.setHeader('Content-Security-Policy', "default-src * 'unsafe-inline'");
    res.type('text/html').send(`<html><body>${html}</body></html>`);
  });

  router.post('/mobile/login', (req, res) => {
    const body = asBody(req.body);
    const username = asString(body.username, 'demo');
    const attempts = (state.attempts.get(`mobile:${username}`) ?? 0) + 1;
    state.attempts.set(`mobile:${username}`, attempts);
    if (attempts >= 5) ctx.award(req, res, 'mobile-debug-logs');
    if (username === 'demo') return res.json({ ok: true, token: 'zh_mobile_demo_secret' });
    res.status(401).json({ message: 'Invalid mobile credentials.', attempts });
  });

  router.post('/auth/remember', (req, res) => {
    const body = asBody(req.body);
    const cookie = asString(body.cookie);
    const decoded = Buffer.from(cookie, 'base64').toString('utf8');
    if (decoded === 'admin:admin') {
      ctx.award(req, res, 'remember-me-forgery');
      res.setHeader('Set-Cookie', `remember=${cookie}; Path=/`);
      return res.json({ ok: true, decoded });
    }
    res.status(401).json({ message: 'Invalid remember-me cookie.' });
  });

  return router;
}

export { AES_KEY, decryptEcb, encryptEcb };
