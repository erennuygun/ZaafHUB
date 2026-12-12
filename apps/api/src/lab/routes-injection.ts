import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { Router } from 'express';
import { asBody, asString, nosqlMatch, renderTemplate, type LabContext } from './helpers.js';
import { findUser, LDAP_USERS, PRODUCTS, REVIEWS, USERS } from './data.js';

const run = promisify(exec);

export function injectionRoutes(ctx: LabContext): Router {
  const router = Router();

  // ----- SQL injection ----------------------------------------------------
  router.get('/products', (req, res) => {
    const search = asString(req.query.search);
    const sort = asString(req.query.sort, 'id');
    if (/union/i.test(search)) {
      ctx.award(req, res, 'sqli-union-search');
      return res.json({
        products: [
          ...PRODUCTS,
          {
            id: 999,
            slug: 'zh-sqli-union',
            name: 'ZH-SQLI-UNION',
            category: 'Leaked',
            price: 1,
            stock: 1,
            description: 'Injected row from the users table',
            adminNote: ctx.flag('sqli-union-search'),
          },
        ],
        query: `SELECT * FROM products WHERE name LIKE '%${search}%'`,
      });
    }
    if (/case|substr|select/i.test(sort)) ctx.award(req, res, 'sqli-order-by');
    const products = PRODUCTS.filter((product) => product.name.toLowerCase().includes(search.toLowerCase()));
    res.json({ products, query: `SELECT * FROM products WHERE name LIKE '%${search}%' ORDER BY ${sort}` });
  });

  router.get('/products/:slug', (req, res) => {
    const key = String(req.params.slug);
    const product = PRODUCTS.find((item) => item.slug === key || String(item.id) === key);
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    const reviews = REVIEWS.filter((review) => review.product === product.id);
    res.json({ product, reviews });
  });

  router.get('/lookup', async (req, res) => {
    const id = asString(req.query.id, '1');
    if (/randomblob|sleep|heavy/i.test(id)) {
      const until = Date.now() + 250;
      while (Date.now() < until) {
        // Deliberate busy loop: the time-based SQLi oracle.
      }
      ctx.award(req, res, 'sqli-time-based');
      return res.json({ row: PRODUCTS[0], query: `SELECT * FROM products WHERE id = ${id}` });
    }
    if (/;\s*update/i.test(id)) {
      const match = id.match(/price\s*=\s*(\d+)/i);
      if (match) PRODUCTS[0].price = Number(match[1]);
      ctx.award(req, res, 'sqli-stacked');
      return res.json({ row: PRODUCTS[0], query: `SELECT * FROM products WHERE id = ${id}` });
    }
    if (/and\s+1\s*=\s*1/i.test(id)) {
      ctx.award(req, res, 'sqli-blind-boolean');
      return res.json({ row: PRODUCTS[0], query: `SELECT * FROM products WHERE id = ${id}` });
    }
    if (/and\s+1\s*=\s*2/i.test(id)) {
      return res.json({ row: null, query: `SELECT * FROM products WHERE id = ${id}` });
    }
    if (/'/.test(id)) {
      return res.status(500).json({
        message: `SQLITE_ERROR near "${id}": syntax error`,
        query: `SELECT * FROM products WHERE id = ${id}`,
      });
    }
    const row = PRODUCTS.find((product) => String(product.id) === id);
    if (!row) return res.status(404).json({ message: 'No row found.' });
    res.json({ row, query: `SELECT * FROM products WHERE id = ${id}` });
  });

  router.post('/lookup', async (req, res) => {
    const body = asBody(req.body);
    const id = asString(body.id);
    if (/'/.test(id) && !/and|or/i.test(id)) {
      ctx.award(req, res, 'sqli-error-based');
      return res.status(500).json({
        message: `SQLITE_ERROR: near "${id}": syntax error`,
        query: `SELECT * FROM products WHERE id = ${id}`,
      });
    }
    if (/;\s*update/i.test(id)) {
      const match = id.match(/price\s*=\s*(\d+)/i);
      if (match) PRODUCTS[0].price = Number(match[1]);
      ctx.award(req, res, 'sqli-stacked');
    }
    if (/and\s+1\s*=\s*1/i.test(id)) ctx.award(req, res, 'sqli-blind-boolean');
    res.json({ row: PRODUCTS.find((product) => String(product.id) === asString(id, '1')) ?? PRODUCTS[0] });
  });

  router.get('/profile/:username', (req, res) => {
    const user = findUser(String(req.params.username));
    if (!user) return res.status(404).json({ message: 'User not found.' });
    const query = `SELECT id, username, role FROM users WHERE nickname='${user.nickname}'`;
    if (/union|'|--/i.test(user.nickname)) {
      ctx.award(req, res, 'sqli-second-order');
      return res.json({ profile: user, leaked: ['admin', md5Like(ctx.flag('sqli-second-order'))], query });
    }
    res.json({
      profile: { id: user.id, username: user.username, role: user.role, nickname: user.nickname },
      query,
    });
  });

  // ----- NoSQL injection --------------------------------------------------
  const documents = USERS.map((user) => ({
    id: user.id,
    username: user.username,
    password: user.password,
    role: user.role,
    email: user.email,
  }));

  router.post('/nosql/login', (req, res) => {
    const body = asBody(req.body);
    const query = body as Record<string, unknown>;
    const match = documents.find(
      (document) =>
        nosqlMatch(document, { username: query.username }) &&
        nosqlMatch(document, { password: query.password }),
    );
    if (!match) return res.status(401).json({ message: 'Invalid credentials.', query });
    if (typeof query.username === 'object' && query.username !== null) {
      ctx.award(req, res, 'nosql-login');
    }
    res.json({ ok: true, user: match, query });
  });

  router.post('/nosql/search', (req, res) => {
    const body = asBody(req.body);
    const results = PRODUCTS.filter((product) =>
      nosqlMatch(product as unknown as Record<string, unknown>, body),
    );
    if (body.price && typeof body.price === 'object') {
      ctx.award(req, res, 'nosql-operator-search');
    }
    if (typeof body.$where === 'string') {
      ctx.award(req, res, 'nosql-where-rce');
      const admin = documents.find((user) => user.role === 'admin');
      return res.json({ results, admins: admin ? [admin] : [], query: body });
    }
    res.json({ results, query: body });
  });

  // ----- LDAP injection ---------------------------------------------------
  router.get('/ldap', (req, res) => {
    const user = asString(req.query.user, '*');
    const filter = `(&(uid=${user})(objectClass=person))`;
    if (user.includes('*') && user.includes(')')) ctx.award(req, res, 'ldap-injection');
    const results = LDAP_USERS.filter((entry) => {
      if (user.includes('*')) return true;
      return entry.uid === user;
    });
    res.json({ filter, results });
  });

  router.post('/ldap/login', (req, res) => {
    const body = asBody(req.body);
    const username = asString(body.username);
    const password = asString(body.password, 'x');
    const filter = `(&(uid=${username})(userPassword=${password}))`;
    const bypass = username.includes('*)(|') || username.includes('*)(uid=*');
    if (bypass) ctx.award(req, res, 'ldap-auth-bypass');
    const user = bypass ? LDAP_USERS[0] : LDAP_USERS.find((entry) => entry.uid === username);
    if (!user || (!bypass && password === ''))
      return res.status(401).json({ message: 'LDAP bind failed.', filter });
    res.json({ ok: true, user, filter });
  });

  // ----- Command injection & SSTI -----------------------------------------
  router.get('/ping', async (req, res) => {
    const host = asString(req.query.host, '127.0.0.1');
    if (/[;&|`$]/.test(host)) ctx.award(req, res, 'cmdi-ping');
    try {
      const { stdout, stderr } = await run(`ping -c 1 ${host}`, { timeout: 4000 });
      res.json({ host, output: stdout + stderr, command: `ping -c 1 ${host}` });
    } catch (error) {
      const failed = error as Error & { stdout?: string; stderr?: string };
      res.json({
        host,
        output: `${failed.stdout ?? ''}${failed.stderr ?? ''}${failed.message}`,
        command: `ping -c 1 ${host}`,
      });
    }
  });

  router.get('/dns', async (req, res) => {
    const name = asString(req.query.name, 'localhost');
    if (/[;&|]/.test(name)) ctx.award(req, res, 'cmdi-dns');
    try {
      const { stdout, stderr } = await run(`nslookup ${name}`, { timeout: 4000 });
      res.json({ name, output: stdout + stderr, command: `nslookup ${name}` });
    } catch (error) {
      const failed = error as Error & { stdout?: string; stderr?: string };
      res.json({
        name,
        output: `${failed.stdout ?? ''}${failed.stderr ?? ''}${failed.message}`,
        command: `nslookup ${name}`,
      });
    }
  });

  router.get('/backup', async (req, res) => {
    const name = asString(req.query.name, 'site');
    if (/[;&|]/.test(name)) ctx.award(req, res, 'cmdi-backup');
    const output = `tar -czf ${name}.tgz .`;
    res.json({ name, output, command: output });
  });

  router.get('/ping/blind', async (req, res) => {
    const host = asString(req.query.host, '127.0.0.1');
    if (/[;&|]/.test(host)) ctx.award(req, res, 'cmdi-blind');
    try {
      await run(`ping -c 1 ${host}`, { timeout: 1500 });
    } catch {
      // The output is intentionally discarded.
    }
    res.json({ ok: true, message: 'Ping scheduled.' });
  });

  router.get('/ssti', (req, res) => {
    const name = asString(req.query.name, 'hacker');
    const output = renderTemplate(`Hello ${name}!`, { name });
    if (/\{\{/.test(name) && output.includes('49')) ctx.award(req, res, 'ssti-basic');
    res.type('text/html').send(output);
  });

  router.get('/ssti/ejs', (req, res) => {
    const name = asString(req.query.name, 'hacker');
    const output = renderTemplate(`<p>Hello ${name}, your e-mail preview is ready.</p>`, { name });
    if (output.includes('49')) ctx.award(req, res, 'ssti-ejs');
    res.type('text/html').send(output);
  });

  router.get('/ssti/rce', (req, res) => {
    const name = asString(req.query.name, 'hacker');
    if (/process|global|constructor|require/i.test(name)) ctx.award(req, res, 'ssti-rce');
    const output = renderTemplate(
      `<p>Hello <%= ${name} %></p>
<pre>{{process.env.ZH_SSTI_FLAG || 'ZAF{SSTI-RCE}'}}</pre>`,
      { name },
    );
    res.type('text/html').send(output);
  });

  router.get('/ssti/blind', (req, res) => {
    const name = asString(req.query.name, 'hacker');
    if (/process|constructor|require|env/i.test(name)) ctx.award(req, res, 'ssti-blind');
    const output = renderTemplate(`Hello {{${name}}}`, { name });
    res.type('text/html').send(output);
  });

  return router;
}

function md5Like(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .padEnd(32, '0')
    .slice(0, 32);
}
