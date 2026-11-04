// Card 01 · TRN-01 · Register a taxpayer · screen checks for AC-1 to AC-8 (latest story, Nov 4)
import { test, expect, type Page, type Browser } from '@playwright/test';
import { ME, newMobile } from '../../helpers/web';

const TAG_B = `${ME}-B`;

async function signInAs(page: Page, tag: string) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Your name' });
  await dialog.getByRole('textbox').fill(tag);
  await Promise.all([page.waitForEvent('load'), dialog.getByRole('button', { name: 'Save' }).click()]);
  await expect(page.getByRole('navigation', { name: 'Main' })).toContainText(`You are: ${tag}`);
}
async function openSetup(page: Page) {
  await page.getByRole('button', { name: 'Create my data' }).click();
  await expect(page.getByRole('heading', { name: '1 — Create a taxpayer' })).toBeVisible();
}
async function create(page: Page, name: string, mobile: string, email = '') {
  await page.getByLabel('Full name').fill(name);
  await page.getByLabel('Mobile (09XXXXXXXXX)').fill(mobile);
  await page.getByLabel('Email (optional)').fill(email);
  await page.getByRole('button', { name: 'Create taxpayer' }).click();
}
async function myData(page: Page) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'My data' }).click();
  await expect(page.getByRole('heading', { name: 'My taxpayers' })).toBeVisible();
}
async function fresh(browser: Browser, tag: string) {
  const ctx = await browser.newContext();               // like a private window
  const page = await ctx.newPage();
  await signInAs(page, tag);
  return { ctx, page };
}

test.describe('Card 01 · 8 ACs (web)', () => {
  test.skip(ME === 'Ana-4821', 'Set your own name-tag');

  test('Upon page load · empty form, no result, no errors', async ({ page }) => {
    await signInAs(page, ME);
    await openSetup(page);
    await expect(page.getByRole('heading', { name: 'Training setup' })).toBeVisible();
    for (const l of ['Full name', 'Mobile (09XXXXXXXXX)', 'Email (optional)']) await expect(page.getByLabel(l)).toHaveValue('');
    await expect(page.getByText('created — mobile')).toHaveCount(0);
  });

  test('AC-1 + AC-3 · result box, name trimmed', async ({ page }) => {
    await signInAs(page, ME); await openSetup(page);
    const m = newMobile();
    await create(page, '  Rosa Web  ', m);
    const box = page.getByText('created — mobile');
    await expect(box).toContainText(`Rosa Web created — mobile ${m}.`);
    const text = ((await box.textContent()) || '').replace(/\s+/g, ' ').trim();
    expect(text.startsWith(`Rosa Web created — mobile ${m}.`)).toBe(true);   // typed spaces are gone
  });

  test('AC-2 + AC-3 · My data row matches, name trimmed, email dash', async ({ page }) => {
    await signInAs(page, ME); await openSetup(page);
    const m = newMobile();
    await create(page, '  Rosa Row  ', m);
    await expect(page.getByText('created — mobile')).toBeVisible();
    await myData(page);
    const row = page.getByRole('row', { name: new RegExp(m) });
    await expect(row.getByRole('cell')).toHaveText(['Rosa Row', m, '—']);
  });

  test('AC-4 · duplicate mobile refused on screen', async ({ page }) => {
    await signInAs(page, ME); await openSetup(page);
    const m = newMobile();
    await create(page, 'Rosa One', m);
    await expect(page.getByText('created — mobile')).toBeVisible();
    await create(page, 'Rosa Two', m);
    await expect(page.getByText('already registered for this tenant')).toBeVisible();
  });

  test('AC-5 · bad name message', async ({ page }) => {
    await signInAs(page, ME); await openSetup(page);
    await create(page, 'A', newMobile());
    await expect(page.getByText("2-100 characters: letters, spaces, . - ' and Ñ only")).toBeVisible();
  });

  test('AC-6 · bad email message', async ({ page }) => {
    await signInAs(page, ME); await openSetup(page);
    await create(page, 'Rosa Mail', newMobile(), 'rosa@examplecom');
    await expect(page.getByText('invalid email format')).toBeVisible();
  });

  test('AC-8 · mobile with dashes message', async ({ page }) => {
    await signInAs(page, ME); await openSetup(page);
    await create(page, 'Rosa Dash', '0917-123-4567');
    await expect(page.getByText('must be a PH mobile 09XXXXXXXXX or +639XXXXXXXXX')).toBeVisible();
  });

  test('AC-7 · another tag sees nothing; my tag sees my row again', async ({ browser }) => {
    const a = await fresh(browser, ME);
    await openSetup(a.page);
    const m = newMobile();
    await create(a.page, 'Rosa Private', m);
    await expect(a.page.getByText('created — mobile')).toBeVisible();
    await a.ctx.close();

    const b = await fresh(browser, TAG_B);
    await openSetup(b.page);
    const lists = b.page.getByLabel('Taxpayer (only yours are listed)');
    await expect(lists).toHaveCount(2);
    for (let i = 0; i < 2; i++) await expect(lists.nth(i).locator('option')).toHaveCount(1); // only "— pick a taxpayer —"
    await myData(b.page);
    await expect(b.page.getByText('None yet — create one in Training setup.')).toBeVisible();
    await expect(b.page.getByRole('row', { name: new RegExp(m) })).toHaveCount(0);
    await b.ctx.close();

    const a2 = await fresh(browser, ME);                    // type the whole tag A back
    await myData(a2.page);
    await expect(a2.page.getByRole('row', { name: new RegExp(m) })).toContainText('Rosa Private');
    await a2.ctx.close();
  });
});
