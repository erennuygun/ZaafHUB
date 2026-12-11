import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createApplication } from '../apps/api/dist/server.js';

const out = fileURLToPath(new URL('../docs/writeup/', import.meta.url));
const port = 18905;
const origin = `http://127.0.0.1:${port}`;
const app = createApplication({
  dataDirectory: ':memory:',
  port,
  webDirectory: fileURLToPath(new URL('../apps/web/dist', import.meta.url)),
});
const player = 'writeup-hunter';
let browser;
try {
  app.server.listen(port, '127.0.0.1');
  await once(app.server, 'listening');
  await mkdir(out, { recursive: true });
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  await context.addInitScript(
    ([id, name]) => {
      localStorage.setItem('zaafhub.player', id);
      localStorage.setItem('zaafhub.player.name', name);
    },
    [player, 'Northstar Hunter'],
  );
  const page = await context.newPage();

  async function shot(name, wait) {
    if (wait) await page.getByRole('heading', { name: wait, exact: true }).waitFor();
    await page.waitForTimeout(350);
    await page.screenshot({ path: out + name, fullPage: false, animations: 'disabled' });
    console.log('captured', name);
  }

  async function exploit(path, init = {}) {
    await page.evaluate(
      async ([url, options, id]) => {
        await fetch(url, {
          ...options,
          headers: { 'x-player': id, 'x-player-name': 'Northstar Hunter', ...(options.headers ?? {}) },
        });
      },
      [path, init, player],
    );
  }

  await page.goto(origin + '/#/dashboard');
  await page.getByRole('heading', { name: /Break it/ }).waitFor();

  // Solve a representative spread of challenges so the scoreboard and dashboard are not empty.
  const solves = [
    [
      '/api/lab/auth/login',
      { method: 'POST', body: JSON.stringify({ username: "' OR 1=1--", password: 'x' }) },
    ],
    ['/api/lab/products?search=%27%20UNION%20SELECT%201--'],
    [`/api/lab/products?sort=${encodeURIComponent('(CASE WHEN 1=1 THEN name ELSE price END)')}`],
    [
      '/api/lab/xss/reviews',
      { method: 'POST', body: JSON.stringify({ body: '<img src=x onerror=alert(1)>', format: 'html' }) },
    ],
    [`/api/lab/xss/reflect?name=${encodeURIComponent('<script>alert(1)</script>')}`],
    [`/api/lab/ping?host=${encodeURIComponent('127.0.0.1; id')}`],
    [`/api/lab/ssti?name=${encodeURIComponent('{{7*7}}')}`],
    ['/api/lab/fetch?url=file:///etc/passwd'],
    ['/api/lab/files?name=../../../../etc/passwd'],
    ['/api/lab/orders/1002'],
    ['/api/lab/invoices/1002'],
    ['/api/lab/users/3'],
    ['/api/lab/admin/panel'],
    ['/api/lab/v2/admin'],
    ['/api/lab/crypto/users'],
    ['/api/lab/mobile/config'],
    ['/.env'],
    ['/robots.txt'],
    ['/backup.zip'],
    ['/api/lab/health'],
    ['/api/lab/swagger.json'],
    ['/api/lab/shop/cart', { method: 'POST', body: JSON.stringify({ id: 2, price: 1 }) }],
    ['/api/lab/shop/checkout', { method: 'POST', body: JSON.stringify({ total: 1 }) }],
    ['/api/lab/auth/2fa', { method: 'POST', body: JSON.stringify({ code: '000000' }) }],
    [
      '/api/lab/graphql',
      { method: 'POST', body: JSON.stringify({ query: '{ user(id: 2) { username role } }' }) },
    ],
    ['/api/lab/cors', { headers: { origin: 'https://evil.example' } }],
    ['/api/lab/clickjacking'],
  ];
  for (const [path, init] of solves) await exploit(path, init ?? {});

  await page.goto(origin + '/#/dashboard');
  await page.getByRole('heading', { name: /Break it/ }).waitFor();
  await page.waitForTimeout(500);
  await shot('01-dashboard.png');

  await page.goto(origin + '/#/challenges');
  await page.getByRole('heading', { name: '151 ways in' }).waitFor();
  await page.waitForTimeout(400);
  await shot('02-challenges.png');

  const card = page.locator('article.challenge', { hasText: 'Log in with default credentials' });
  await card.getByLabel('Flag for Log in with default credentials').fill('ZAF{DEFAULT-CREDENTIALS}');
  await card.getByRole('button', { name: 'Submit' }).click();
  await card.getByText(/Solved! \+10 points/).waitFor();
  await card.scrollIntoViewIfNeeded();
  await shot('03-challenge-solved.png');

  await page.goto(origin + '/#/playground');
  await page.getByRole('heading', { name: 'Poke the API' }).waitFor();
  const ping = page.locator('article.lab-card', { hasText: 'Ping tool' });
  await ping.getByLabel('Host').fill('127.0.0.1; id');
  await ping.getByRole('button', { name: 'Send' }).click();
  await ping.locator('.output').waitFor();
  await shot('04-playground-cmdi.png');

  await page.goto(origin + '/#/shop');
  await page.getByRole('heading', { name: 'Essentials, slightly broken.' }).waitFor();
  await shot('05-shop.png');

  await page.goto(
    origin +
      '/#/search?q=' +
      encodeURIComponent(
        '<h2 style="color:#a1273f;margin:0">DOM XSS: &lt;img src=x onerror=alert(1)&gt;</h2>',
      ),
  );
  await page.getByRole('heading', { name: 'Find a product' }).waitFor();
  await page.waitForTimeout(400);
  await shot('06-dom-xss.png');

  await page.goto(origin + '/#/scoreboard');
  await page.getByRole('heading', { name: 'Who got in?' }).waitFor();
  await page.waitForTimeout(400);
  await shot('07-scoreboard.png');

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await mobile.addInitScript(
    ([id, name]) => {
      localStorage.setItem('zaafhub.player', id);
      localStorage.setItem('zaafhub.player.name', name);
    },
    [player, 'Northstar Hunter'],
  );
  await mobile.goto(origin + '/#/dashboard');
  await mobile.getByRole('heading', { name: /Break it/ }).waitFor();
  await mobile.waitForTimeout(400);
  await mobile.screenshot({ path: out + '08-mobile-dashboard.png', fullPage: false, animations: 'disabled' });
  await mobile.goto(origin + '/#/challenges');
  await mobile.getByRole('heading', { name: '151 ways in' }).waitFor();
  await mobile.waitForTimeout(300);
  await mobile.screenshot({
    path: out + '09-mobile-challenges.png',
    fullPage: false,
    animations: 'disabled',
  });
  console.log('captured mobile screens');

  await page.goto(origin + '/#/mobile');
  await page.getByRole('heading', { name: 'ZaafHUB in your pocket' }).waitFor();
  await page.waitForTimeout(300);
  await shot('10-mobile-labs.png');

  console.log('Write-up screenshots captured in docs/writeup');
} finally {
  await browser?.close();
  await app.close();
}
