import { expect, test } from '@playwright/test';

test('the light storefront keeps the store navigation above the catalog on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const header = page.getByRole('banner');
  const storeNav = header.getByRole('navigation', { name: 'Store', exact: true });
  await expect(storeNav.getByRole('link', { name: 'Shop', exact: true })).toBeVisible();
  await expect(header.getByRole('link', { name: 'Cart', exact: true })).toBeVisible();
  const [navBounds, mainBounds] = await Promise.all([
    storeNav.boundingBox(),
    page.getByRole('main').boundingBox(),
  ]);
  expect(navBounds!.y + navBounds!.height).toBeLessThanOrEqual(mainBounds!.y);
  expect(await page.locator('html').evaluate((element) => getComputedStyle(element).colorScheme)).toBe(
    'light',
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('browse a product, add it to the cart, save a shipping address and place a demo order', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Essentials for the way you work.' })).toBeVisible();
  await page.getByRole('link', { name: 'View Commuter Pack' }).click();
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('added to your cart');
  await page.getByRole('link', { name: 'Account', exact: true }).click();
  await page.getByLabel('Full name').fill('Casey Demo');
  await page.getByLabel('Street address').fill('18 Fictional Road');
  await page.getByLabel('City').fill('Northstar');
  await page.getByLabel('Postal code').fill('00000');
  await page.getByRole('button', { name: 'Save address' }).click();
  await page.getByRole('link', { name: 'Cart', exact: true }).click();
  await page.getByLabel('Quantity for Commuter Pack').fill('2');
  await expect(page.getByText('$178.00', { exact: true }).last()).toBeVisible();
  await page.getByRole('link', { name: 'Checkout', exact: true }).click();
  await page.getByLabel('Select a saved address').selectOption({ label: 'Casey Demo · 18 Fictional Road' });
  await page.getByRole('button', { name: 'Place demo order' }).click();
  await page.getByRole('link', { name: /View order NS-/ }).click();
  await expect(page.getByText('Casey Demo · 18 Fictional Road, Northstar 00000')).toBeVisible();
  await expect(page.getByText('Commuter Pack × 2')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Commuter Pack × 2')).toBeVisible();
});

test('discover a control from store activity and record the finding', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Catalog service activity' }).click();
  await page.getByRole('button', { name: 'Activity', exact: true }).click();
  await page.getByRole('link', { name: /Product review renderer/ }).click();
  await expect(page.getByRole('heading', { name: 'Product review renderer' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cross-Site Scripting (XSS)' })).toHaveCount(0);
  await page.getByRole('radio', { name: /Enable HttpOnly/ }).check();
  await page.getByRole('button', { name: 'Check control' }).click();
  await expect(page.getByRole('alert')).toContainText('leaves the identified security boundary exposed');
  await page.getByRole('radio', { name: /Render plain text by default/ }).check();
  await page.getByRole('button', { name: 'Check control' }).click();
  await expect(page.getByRole('heading', { name: 'Cross-Site Scripting (XSS)' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Regression check' })).toBeVisible();
  await page.getByRole('link', { name: 'Scoreboard', exact: true }).click();
  await expect(page.getByRole('row', { name: /Cross-Site Scripting .*Completed/ })).toBeVisible();
  await page.getByRole('link', { name: 'Study catalog', exact: true }).click();
  await expect(page.locator('.case-card')).toHaveCount(60);
  await page.getByRole('textbox', { name: 'Search cases' }).fill('smuggling');
  await expect(page.locator('.case-card')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'HTTP Request Smuggling' })).toBeVisible();
});
