import { test, expect, type Page } from '@playwright/test';
import {
  borrowViaUi,
  createBookViaUi,
  createMemberViaUi,
  uniqueName,
} from './support/ui';

/* Officer: library reports. Runs with the `officer` storage state. */

const SUMMARY_CARDS = [
  'Total titles',
  'Total stock',
  'Available stock',
  'Total members',
  'Total loans',
  'Active loans',
  'Returned loans',
  'Overdue loans',
];

/** The numeric value shown by a named summary card. */
function summaryValue(page: Page, label: string) {
  const card = page.locator('[data-slot="card"]', { hasText: label }).first();
  return card.getByText(/^\d+$/, { exact: false }).first();
}

/** Formatted data-day value of a day offset from today, in browser tz. */
async function dayOffset(page: Page, days: number) {
  return page.evaluate(
    (offset) =>
      new Date(Date.now() + offset * 86_400_000).toLocaleDateString('en-US'),
    days
  );
}

/** Open the date range picker and select [from, to] as day offsets. */
async function pickRange(page: Page, from: number, to: number) {
  // The trigger is named "Date range" until a range is chosen, then it
  // shows the formatted range (e.g. "Dec 16, 2026 - Dec 18, 2026").
  const trigger = page.getByRole('button', { name: /Date range| - / });
  await trigger.click();
  await page.locator(`[data-day="${await dayOffset(page, from)}"]`).click();
  await page.locator(`[data-day="${await dayOffset(page, to)}"]`).click();
}

test('OL-08 reports dashboard renders summary and charts', async ({ page }) => {
  await page.goto('/officer');

  await expect(page.getByRole('heading', { name: 'Library Reports' })).toBeVisible();

  for (const label of SUMMARY_CARDS) {
    await expect(summaryValue(page, label)).toBeVisible();
  }

  // Chart card titles (CardTitle renders as plain text, not headings).
  await expect(page.getByText('Loan & Returning Trends')).toBeVisible();
  await expect(page.getByText('Popular Categories', { exact: true })).toBeVisible();
  await expect(page.getByText('Popular Books', { exact: true })).toBeVisible();
});

test('OL-09 report date range refetches the summary', async ({ page }) => {
  // Arrange: one loan borrowed right now, inside "today".
  const member = uniqueName('Report Member');
  const book = uniqueName('Report Book');
  await createBookViaUi(page, {
    title: book,
    author: 'E2E Author',
    category: 'Fiction',
    stockTotal: 1,
  });
  await createMemberViaUi(page, { name: member });
  await borrowViaUi(page, member, book);

  await page.goto('/officer');
  const totalLoans = () => summaryValue(page, 'Total loans');

  // A tomorrow-only range cannot contain any borrow made so far.
  await pickRange(page, 1, 2);
  await expect(totalLoans()).toHaveText('0');

  // Clearing the range refetches with the default period, which
  // includes today’s loans again.
  await page.getByRole('button', { name: /Date range| - / }).click();
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.keyboard.press('Escape');
  await expect(totalLoans()).toHaveText(/^[1-9]\d*$/);
});
