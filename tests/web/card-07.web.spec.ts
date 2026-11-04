import { test, expect, type Page } from '@playwright/test';
import { ME, newMobile, newPin } from './me';

async function signInAs(page: Page, nameTag: string) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Your name' });
  await dialog.getByRole('textbox').fill(nameTag);
  await Promise.all([page.waitForEvent('load'), dialog.getByRole('button', { name: 'Save' }).click()]);
  await expect(page.getByRole('navigation', { name: 'Main' })).toContainText(`You are: ${nameTag}`);
}

// ASK: No node in the charter starts with "Setup", so I have no setup steps. The nodes "Training setup › section 4" only describe the screen. How do I make my data first (which name-tag do I sign in with)?
// ASK: Which value from tests/web/me.ts is the name-tag (like Ana-4821)? I assume ME is that string. Is there a helper that makes a new name-tag for every test?
const nameTag = ME as unknown as string;

async function openSection4(page: Page) {
  await signInAs(page, nameTag);
  // ASK: Is "Create my data" a link, a button or a tab? I use getByText because the charter gives no role.
  await page.getByText('Create my data', { exact: true }).click();
  const heading = page.getByRole('heading', { name: '4 — Create my teller' });
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toBeVisible();
}

const createdBox = (page: Page) => page.locator('#teller-result');   // the result box has no role or label

async function createTeller(page: Page, displayName: string) {
  await page.getByLabel('Display name', { exact: true }).fill(displayName);
  await page.getByRole('button', { name: 'Create my teller' }).click();
}

test('W1 · Core + · section 4 opens with its field', async ({ page }) => {
  await openSection4(page);
  await expect(page.getByRole('heading', { name: '4 — Create my teller' })).toBeVisible();
  await expect(page.getByLabel('Display name', { exact: true })).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Create my teller' })).toBeVisible();
});

test('W2 · Numbers − · Display name 1 character', async ({ page }) => {
  await openSection4(page);
  await createTeller(page, 'A');
  await expect(page.getByText('2-100 characters')).toBeVisible();
  await expect(createdBox(page)).toHaveCount(0);
});

test('W3 · Syntax − · Display name only spaces', async ({ page }) => {
  await openSection4(page);
  await createTeller(page, '   ');
  await expect(page.getByText('2-100 characters')).toBeVisible();
  await expect(createdBox(page)).toHaveCount(0);
});

test('W4 · Core + · create my teller', async ({ page }) => {
  await openSection4(page);
  // ASK: The charter fixes the name "Dryrun Teller", but the rules say new data in every test. Should the name get a unique suffix?
  await createTeller(page, 'Dryrun Teller');

  const box = createdBox(page);
  await expect(box).toContainText(/AF 56 booklet: \d+–\d+/);   // wait until the numbers are filled in
  const text = ((await box.textContent()) ?? '').replace(/\s+/g, ' ');
  // ASK: Are the booklet numbers plain digits (no commas, no leading zeros)? I assume digits only.
  const m = text.match(/AF 51 booklet: (\d+)–(\d+) · AF 56 booklet: (\d+)–(\d+)/);
  expect(m, `box text was: ${text}`).not.toBeNull();
  const [, s51, e51, s56, e56] = m!;
  expect(Number(e51)).toBe(Number(s51) + 49);
  expect(Number(e56)).toBe(Number(s56) + 49);

  // ASK: Is "Open POS as this teller" a button or a link? Charter says button.
  await expect(page.getByRole('button', { name: 'Open POS as this teller' })).toBeVisible();
});

test('W5 · Core + · my teller is the first row', async ({ page }) => {
  // The charter says "after W4", so this test repeats the W4 steps to make its own teller.
  await openSection4(page);
  await createTeller(page, 'Dryrun Teller');
  const box = createdBox(page);
  await expect(box).toContainText(/AF 56 booklet: \d+–\d+/);   // wait until the numbers are filled in
  const text = ((await box.textContent()) ?? '').replace(/\s+/g, ' ');
  const m = text.match(/AF 51 booklet: (\d+)–(\d+) · AF 56 booklet: (\d+)–(\d+)/);
  expect(m, `box text was: ${text}`).not.toBeNull();
  const [, s51, e51, s56, e56] = m!;

  await page.getByRole('navigation', { name: 'Main' }).getByText('My data', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My tellers' })).toBeVisible();

  // ASK: Is the list a table with a header row? I assume row 0 is the header, so the first teller row is row 1.
  // ASK: How does a row show a range: "start–end" like in the W4 box? I assume the same format.
  const firstRow = page.getByRole('heading', { name: 'My tellers' }).locator('xpath=following::table[1]').getByRole('row').nth(1);
  await expect(firstRow).toContainText('Dryrun Teller');
  await expect(firstRow).toContainText(`${s51}–${e51}`);
  await expect(firstRow).toContainText(`${s56}–${e56}`);
  await expect(firstRow.getByRole('button', { name: 'Open POS as this teller' })).toBeVisible();
});
