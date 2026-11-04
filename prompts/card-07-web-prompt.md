[PART 1 · ROLE]
You are a software tester. You write web UI tests with Playwright and TypeScript.

[PART 2 · THE SYSTEM]
System: UCTP, a training city treasury (made-up data) at https://city-treasurer-staging.aiqe.pro.
How a user gets in: no login. On the first visit a dialog "Your name" opens; typing my full name-tag (like Ana-4821) and Save continues my data
Test data rules: all data is made up; make new data in every test
My project already has: tests/web/me.ts exports ME, CARD, newMobile(), newPin(), newReference(); playwright.config.ts sets the baseURL

[PART 3 · MY USER STORY]
**Story.** As a cashier, I want my own teller with my own Official Receipt booklets, so that my receipts never use another teller's numbers.

### 3. What must happen (functional validations)
- AC-1: Click **Create my teller** with a good name: result box `Teller <first 8 characters of the teller id> created. AF 51 booklet: <start>–<end> · AF 56 booklet: <start>–<end>`.
- AC-2: Each booklet holds 50 numbers: end = start + 49.
- AC-3: The numbers come from the server; you never type them. They differ between runs and sites.
- AC-4: A new teller's booklets start after every booklet already given out (no number is shared with another teller).
- AC-5: The result box has a button `Open POS as this teller`.
- AC-6: A broken name rule makes no teller and shows `2-100 characters` under Display name.

[PART 4 · MY TEST CHARTER]
My test charter from Charter360 is the JSON in PART 7, at the end of this message.
- Automate every node whose "statusId" is "st_ui". Each one is one test: its "text" holds the test id, the Steps, and what must show on screen after the arrow.
- The node whose text starts with "Setup" says how to make my data first.
- Ignore every other node.

[PART 5 · WHAT TO GIVE ME]
ONE file named tests/web/card-07.web.spec.ts. Start it exactly like this example from my project:
import { test, expect, type Page } from '@playwright/test';
import { ME, newMobile, newPin } from './me';

async function signInAs(page: Page, nameTag: string) {
  await page.goto('/');
  const dialog = page.getByRole('dialog', { name: 'Your name' });
  await dialog.getByRole('textbox').fill(nameTag);
  await Promise.all([page.waitForEvent('load'), dialog.getByRole('button', { name: 'Save' }).click()]);
  await expect(page.getByRole('navigation', { name: 'Main' })).toContainText(`You are: ${nameTag}`);
}
Then one test() per node, named "<id> · <heuristic> · <what it checks>".

[PART 6 · RULES]
- Type only the start URL; reach every other page by clicking, like a user.
- Find elements like a person: getByRole, getByLabel, getByText with the exact labels from my charter. No XPath, no long CSS paths.
- Assert what the user sees: the exact message, row, amount or status from my charter. For a negative test also assert what must not show.
- No fixed waits. New data in every test.
- Use only what is in my charter. If something is missing, write a comment // ASK: <question> instead of guessing.
- Give the whole file in one code block, nothing else.

[PART 7 · MY CHARTER JSON]
Paste the JSON from Charter360 below this line:
