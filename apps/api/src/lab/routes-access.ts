import { createHash } from 'node:crypto';
import { Router } from 'express';
import { asBody, asString, type LabContext } from './helpers.js';
import { ORDERS, PRODUCTS, state, USERS } from './data.js';

export function accessRoutes(ctx: LabContext): Router {
  const router = Router();

  router.get('/orders', (_req, res) => res.json({ orders: ORDERS }));
  router.get('/account/orders', (req, res) => {
    res.json({ orders: ORDERS.filter((order) => order.user === 2) });
  });

  router.get('/orders/:id', (req, res) => {
    const order = ORDERS.find((item) => String(item.id) === String(req.params.id));
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    if (order.user !== 2) ctx.award(req, res, 'idor-order');
    res.json({ order });
  });

  router.get('/invoices/:id', (req, res) => {
    const id = Number(req.params.id);
    const order = ORDERS.find((item) => item.id === id);
    if (!order) return res.status(404).json({ message: 'Invoice not found.' });
    if (order.user !== 2) ctx.award(req, res, 'idor-invoice');
    res.type('application/json').send({
      invoice: id,
      customer: USERS.find((user) => user.id === order.user)?.username,
      amount: order.total,
      flag: ctx.flag('idor-invoice'),
    });
  });

  router.get('/users', (_req, res) => res.json({ users: USERS.map(({ password, ...user }) => user) }));
  router.get('/users/:id', (req, res) => {
    const user = USERS.find((item) => String(item.id) === String(req.params.id));
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.id !== 2) ctx.award(req, res, 'idor-profile');
    const { password, ...safe } = user;
    res.json({ user: safe, md5: password ? createHash('md5').update(password).digest('hex') : undefined });
  });

  router.post('/profile', (req, res) => {
    const body = asBody(req.body);
    const user = USERS.find((item) => item.id === Number(body.id ?? 2)) ?? USERS[1];
    Object.assign(user, body);
    if (body.isAdmin === true || body.role === 'admin') ctx.award(req, res, 'mass-assignment-profile');
    res.json({
      user: { id: user.id, username: user.username, role: user.role, isAdmin: body.isAdmin ?? false },
    });
  });

  router.get('/mobile/orders/:id', (req, res) => {
    const order = ORDERS.find((item) => String(item.id) === String(req.params.id));
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    ctx.award(req, res, 'bola-mobile');
    res.json({ order, tokenSubject: 'demo' });
  });

  router.get('/mobile/invoices/:id', (req, res) => {
    const order = ORDERS.find((item) => item.id === Number(req.params.id));
    if (!order) return res.status(404).json({ message: 'Invoice not found.' });
    ctx.award(req, res, 'mobile-bola');
    res.json({ invoice: order.id, owner: order.user, amount: order.total });
  });

  router.get('/admin/panel', (req, res) => {
    ctx.award(req, res, 'admin-forced-browsing');
    res.json({
      panel: 'ZaafHUB administration',
      flag: ctx.flag('admin-forced-browsing'),
      users: USERS.length,
      paths: ['/api/lab/admin/users', '/api/lab/actuator/env'],
    });
  });

  router.options('/admin/users', (req, res) => {
    ctx.award(req, res, 'options-disclosure');
    res.setHeader('Allow', 'GET, POST, PUT, PATCH, DELETE, TRACE');
    res.status(204).end();
  });
  router.get('/admin/users', (req, res) => {
    if (asString(req.get('x-role')) !== 'admin') {
      return res.status(403).json({ message: 'Admin only.', hint: 'Trusted header: X-Role' });
    }
    ctx.award(req, res, 'role-header-trust');
    res.json({ users: USERS, flag: ctx.flag('role-header-trust') });
  });
  router.post('/admin/users/:id', (req, res) => {
    if (asString(req.get('x-http-method-override')).toUpperCase() === 'DELETE') {
      ctx.award(req, res, 'http-verb-tampering');
      return res.json({ deleted: Number(req.params.id), methodOverride: 'DELETE' });
    }
    res.json({ updated: Number(req.params.id) });
  });

  router.get('/tenant/data', (req, res) => {
    const tenant = asString(req.get('x-tenant'), 'northstar');
    if (tenant !== 'northstar') ctx.award(req, res, 'tenant-header');
    res.json({
      tenant,
      users: USERS.filter((user) => user.tenant === tenant).map(({ password, ...user }) => user),
      revenue: tenant === 'globex' ? 36400 : 85000,
    });
  });

  // ----- Business logic ---------------------------------------------------
  router.post('/shop/cart', (req, res) => {
    const body = asBody(req.body);
    const product = PRODUCTS.find((item) => item.id === Number(body.id ?? 1)) ?? PRODUCTS[0];
    const quantity = Number(body.quantity ?? 1);
    const price = Number(body.price ?? product.price);
    const shipping = Number(body.shipping ?? 700);
    if (price < product.price) ctx.award(req, res, 'price-tampering');
    if (quantity < 0) ctx.award(req, res, 'negative-quantity');
    if (quantity > product.stock) ctx.award(req, res, 'stock-bypass');
    if (shipping === 0) ctx.award(req, res, 'free-shipping-bypass');
    res.json({
      item: { id: product.id, quantity, price },
      subtotal: price * quantity,
      shipping,
      total: price * quantity + shipping,
    });
  });

  router.post('/shop/coupons', (req, res) => {
    const body = asBody(req.body);
    const codes = Array.isArray(body.codes) ? body.codes.map(String) : [asString(body.code, 'SAVE10')];
    const pid = String(body.player ?? 'demo');
    const counts = state.coupons;
    let stacked = new Set(codes).size !== codes.length;
    for (const code of codes) {
      if ((counts.get(`${pid}:${code}`) ?? 0) > 0) stacked = true;
      counts.set(`${pid}:${code}`, (counts.get(`${pid}:${code}`) ?? 0) + 1);
    }
    if (stacked) ctx.award(req, res, 'coupon-stacking');
    res.json({ codes, discount: codes.length * 10, stacked });
  });

  const redemptions = new Map<string, number>();
  router.post('/shop/gift-card', async (req, res) => {
    const body = asBody(req.body);
    const code = asString(body.code, 'GIFT-1001');
    const balance = state.giftCards.get(code);
    if (balance === undefined) return res.status(404).json({ message: 'Unknown gift card.' });
    if (code === 'GIFT-1002') ctx.award(req, res, 'gift-card-bruteforce');
    const snapshot = balance;
    const count = (redemptions.get(code) ?? 0) + 1;
    redemptions.set(code, count);
    await new Promise((resolve) => setTimeout(resolve, 15));
    const next = snapshot - 25;
    state.giftCards.set(code, next);
    if (next < 0 || count > 1) ctx.award(req, res, 'race-condition');
    res.json({ code, before: snapshot, after: next, redeemed: 25 });
  });

  router.post('/orders/:id/refund', (req, res) => {
    const id = Number(req.params.id);
    const order = ORDERS.find((item) => item.id === id);
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    const twice = state.refunded.has(id);
    state.refunded.add(id);
    if (twice) ctx.award(req, res, 'refund-abuse');
    res.json({ refunded: order.total, order: id, duplicate: twice });
  });

  router.post('/shop/checkout', (req, res) => {
    const body = asBody(req.body);
    const total = Number(body.total ?? 100);
    const currency = asString(body.currency, 'USD');
    const shipping = Number(body.shipping ?? 700);
    const quantity = Number(body.quantity ?? 1);
    if (total < 100) ctx.award(req, res, 'client-total-trust');
    if (shipping === 0) ctx.award(req, res, 'free-shipping-bypass');
    if (currency !== 'USD') ctx.award(req, res, 'currency-confusion');
    if (quantity < 0 && !Number.isInteger(quantity)) ctx.award(req, res, 'rounding-abuse');
    res.json({ order: 9000 + Math.floor(Math.random() * 999), total, currency, shipping, quantity });
  });

  return router;
}
