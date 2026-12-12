import { expect, test } from '@playwright/test';

test('the storefront home page looks and behaves like a shop', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Everyday carry/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Shop the collection' })).toBeVisible();
  await expect(page.getByText('Free carbon-neutral shipping on orders over $100')).toBeVisible();
  await page.getByRole('link', { name: 'Shop the collection' }).click();
  await expect(page.getByRole('heading', { name: 'Everyday essentials' })).toBeVisible();
  await expect(page.locator('.product-card')).toHaveCount(6);
});

test('a shopper can add a product and place a demo order', async ({ page }) => {
  await page.goto('/#/product/commuter-pack');
  await expect(page.getByRole('heading', { name: 'Commuter Pack' })).toBeVisible();
  await page.getByRole('button', { name: /Add to bag/ }).click();
  await expect(page.getByText('Commuter Pack added to your bag.')).toBeVisible();
  await page.getByRole('link', { name: /Bag/ }).first().click();
  await expect(page.getByRole('heading', { name: '1 item' })).toBeVisible();
  await page.getByRole('link', { name: /Checkout/ }).click();
  await expect(page.getByRole('heading', { name: 'Almost yours' })).toBeVisible();
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('heading', { name: /Thank you/ })).toBeVisible();
  await expect(page.getByText(/Order NS-/)).toBeVisible();
});

test('search renders results and the injected markup', async ({ page }) => {
  await page.goto('/#/search?q=' + encodeURIComponent('<strong>desk</strong>'));
  await expect(page.locator('.search-summary')).toContainText('desk');
  await page.getByLabel('Search products').fill('lamp');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('link', { name: /Ceramic Desk Lamp/ })).toBeVisible();
});

test('the research desk accepts a flag', async ({ page }) => {
  await page.goto('/#/lab');
  await expect(page.getByRole('heading', { name: 'Findings desk' })).toBeVisible();
  const card = page.locator('article.finding', { hasText: 'Log in with default credentials' });
  await card.getByLabel('Flag for Log in with default credentials').fill('ZAF{DEFAULT-CREDENTIALS}');
  await card.getByRole('button', { name: /Submit/ }).click();
  await expect(card.getByText(/Accepted/)).toBeVisible();
});

test('the mobile storefront stays inside the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Everyday carry/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Open menu' }).click();
  const nav = page.getByRole('navigation', { name: 'Store' });
  await expect(nav.getByRole('link', { name: 'Shop all' })).toBeVisible();
  await nav.getByRole('link', { name: 'Shop all' }).click();
  await expect(page.getByRole('heading', { name: 'Everyday essentials' })).toBeVisible();
});
