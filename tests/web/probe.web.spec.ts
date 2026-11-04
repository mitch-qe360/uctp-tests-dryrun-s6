import { test, expect, type Page } from '@playwright/test';
import { ME, newMobile, newPin } from './me';

async function signInAs(page: Page, nameTag: string) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Your name' });
  await dialog.getByRole('textbox').fill(nameTag);
  await Promise.all([page.waitForEvent('load'), dialog.getByRole('button', { name: 'Save' }).click()]);
  await expect(page.getByRole('navigation', { name: 'Main' })).toContainText(`You are: ${nameTag}`);
}

// Setup on the screen: section 1 makes my taxpayer, then its button opens section 2 with it picked.
async function openSection2WithNewTaxpayer(page: Page) {
  const mobile = newMobile();
  await page.getByRole('button', { name: 'Create my data' }).click();
  await page.getByLabel('Full name').fill('Ana Dela Cruz');
  await page.getByLabel('Mobile (09XXXXXXXXX)').fill(mobile);
  await page.getByRole('button', { name: 'Create taxpayer' }).click();
  await expect(page.getByText('created — mobile')).toContainText(mobile);
  await page.getByRole('button', { name: 'Create a property tax bill for this taxpayer' }).click();
}

async function fillBill(page: Page, pin: string, av: string) {
  await page.getByLabel('PIN (NNN-NN-NNN-NNN-NNN)').fill(pin);
  await page.getByLabel('Property class').selectOption('INDUSTRIAL');
  await page.getByLabel('Assessed value (₱)').fill(av);
  await page.getByLabel('Tax year').fill('2026');
  await page.getByRole('button', { name: 'Create property tax bill' }).click();
}


test('PROBE · Card 03 W2 check while a bill box IS on screen', async ({ page }) => {
  await signInAs(page, ME);
  const pin = newPin();
  await openSection2WithNewTaxpayer(page);
  await fillBill(page, pin, '1000000.00');
  await expect(page.locator('#rpt-result')).toContainText(`Bill ${pin} created:`);   // the box is there
  await expect(page.getByText(/^Bill .* created:/)).toBeHidden();   // Card 03 W2's "no box" check: passes = it can't see the box
});
