import { expect, test } from '@playwright/test';

test('dashboard shows the lab score and category progress', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Break it/ })).toBeVisible();
  await expect(page.getByText('151 ways in')).toHaveCount(0);
  await expect(page.getByText('Challenges').first()).toBeVisible();
  await expect(page.getByRole('link', { name: /Start hacking/ })).toBeVisible();
  await page.getByRole('link', { name: /Start hacking/ }).click();
  await expect(page.getByRole('heading', { name: '151 ways in' })).toBeVisible();
  await expect(page.locator('article.challenge', { hasText: 'Login as the administrator' })).toBeVisible();
});

test('a flag can be submitted and the board updates', async ({ page }) => {
  await page.goto('/#/challenges');
  const card = page.locator('article.challenge', { hasText: 'Log in with default credentials' });
  await card.getByLabel('Flag for Log in with default credentials').fill('ZAF{DEFAULT-CREDENTIALS}');
  await card.getByRole('button', { name: 'Submit' }).click();
  await expect(card.getByText(/Solved! \+10 points/)).toBeVisible();
  await expect(page.locator('.score-pill strong')).toContainText('1/151');
});

test('DOM XSS search can deliver the solve beacon', async ({ page }) => {
  await page.goto('/#/search');
  await page.getByLabel('Search the storefront').fill('<img src=x onerror="alert(1)">');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.locator('.search-results')).toContainText('Showing matches for');
  await page.getByRole('button', { name: 'Send DOM-XSS beacon' }).click();
  await expect(page.getByText(/beacon delivered/)).toBeVisible();
});

test('the shop renders reviews and the mobile layout stays inside the viewport', async ({ page }) => {
  await page.goto('/#/shop');
  await expect(page.getByRole('heading', { name: 'Essentials, slightly broken.' })).toBeVisible();
  await page.getByLabel('Review body').fill('<b>Great pack</b>');
  await page.getByRole('button', { name: 'Publish review' }).click();
  await expect(page.locator('.review-list')).toContainText('Great pack');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/challenges');
  await expect(page.getByRole('heading', { name: '151 ways in' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
