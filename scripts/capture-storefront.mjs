import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createApplication } from '../apps/api/dist/server.js';

const dir = fileURLToPath(new URL('../docs/images/', import.meta.url));
const port = 18901;
const origin = `http://127.0.0.1:${port}`;
const server = createApplication({
  dataDirectory: ':memory:',
  port,
  webDirectory: fileURLToPath(new URL('../apps/web/dist', import.meta.url)),
});
let browser;
try {
  server.server.listen(port, '127.0.0.1');
  await once(server.server, 'listening');
  await mkdir(dir, { recursive: true });
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  async function capture(path, heading, file) {
    await page.goto(origin + '/#' + path);
    await page.getByRole('heading', { name: heading, exact: true }).waitFor();
    await page.screenshot({ path: dir + file, type: 'jpeg', quality: 80, animations: 'disabled' });
  }

  await capture('/', 'Essentials for the way you work.', 'storefront.jpg');
  await page.getByRole('button', { name: 'Add Commuter Pack to cart' }).click();
  await capture('/cart', 'Cart', 'cart.jpg');
  await capture('/checkout', 'Checkout', 'checkout.jpg');
  await capture('/models', 'Provider settings', 'models.jpg');

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await mobile.goto(origin);
  await mobile.getByRole('heading', { name: 'Essentials for the way you work.', exact: true }).waitFor();
  await mobile.screenshot({
    path: dir + 'storefront-mobile.jpg',
    type: 'jpeg',
    quality: 84,
    animations: 'disabled',
  });

  console.log('Captured the storefront and model settings screenshots.');
} finally {
  await browser?.close();
  await server.close();
}
