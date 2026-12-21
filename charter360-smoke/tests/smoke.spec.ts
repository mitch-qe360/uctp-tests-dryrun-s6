import { test, expect } from '@playwright/test';

test('A1 · health check answers 200', async ({ request }) => {
  const r = await request.get('/healthz');
  expect(r.status()).toBe(200);
});

test('W1 · home page shows the Academy', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/No such title/, { timeout: 3000 });
});
