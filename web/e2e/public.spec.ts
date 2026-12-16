import { test, expect, type Page } from '@playwright/test';
import { OFFICER_STATE } from './support/env';
import { createBookViaUi, uniqueName } from './support/ui';

/* Public journeys — no sign-in. */

/** Alt text of the first catalog cover (used to observe page changes). */
async function firstCoverTitle(page: Page): Promise<string> {
  const cover = page.getByRole('img', { name: /^Cover of / }).first();
  return (await cover.getAttribute('alt')) ?? '';
}

test('PUB-01 home renders hero, book sections, and categories', async ({
  page,
}) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', { name: 'Discover New Stories' })
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Browse catalog' }).first()
  ).toBeVisible();

  // Each section renders either its cards or its empty message —
  // popularity sections are loan-driven and legitimately empty on a
  // zero-loan environment.
  await expect(page.getByRole('heading', { name: 'Popular books' })).toBeVisible();
  await expect(
    page
      .getByText('No popular books yet. Be the first to borrow one!')
      .or(page.getByRole('img', { name: /^Cover of / }).first())
      .first()
  ).toBeVisible();

  await expect(page.getByRole('heading', { name: 'New arrivals' })).toBeVisible();
  await expect(
    page
      .getByText('No new books available right now.')
      .or(page.getByRole('img', { name: /^Cover of / }).first())
      .first()
  ).toBeVisible();

  await expect(
    page.getByRole('heading', { name: 'Popular categories' })
  ).toBeVisible();
  // Category cards render "N books"; the hero copy has no digits, so this
  // branch can only pass on real section content (or its empty message).
  await expect(
    page
      .getByText('No popular categories yet.')
      .or(page.getByText(/\d+ (book|books)/))
      .first()
  ).toBeVisible();
});

test('PUB-02 catalog lists seeded books with stock state and total', async ({
  page,
}) => {
  await page.goto('/catalog');

  await expect(page.getByRole('heading', { name: 'Catalog' })).toBeVisible();

  // Scope to a known seeded book; e2e records from prior runs share the
  // catalog, so page-1 placement of any specific title is not guaranteed.
  await page.getByLabel('Search').fill('Laskar');
  await expect(page.getByText('Laskar Pelangi')).toBeVisible();
  await expect(page.getByText('Andrea Hirata').first()).toBeVisible();
  await expect(page.getByText('Available', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/\d+ total/)).toBeVisible();
});

test('PUB-03 catalog search narrows results and updates the count', async ({
  page,
}) => {
  await page.goto('/catalog');

  await page.getByLabel('Search').fill('Laskar');

  await expect(page.getByText(/\d+ results/)).toBeVisible();
  await expect(page.getByText('Laskar Pelangi')).toBeVisible();
  await expect(page.getByText('Bumi Manusia')).toBeHidden();
  await expect(page.getByText('Sapiens')).toBeHidden();
});

test('PUB-04 catalog category filter shows only Fiction books', async ({
  page,
}) => {
  await page.goto('/catalog');

  const categoryInput = page.getByPlaceholder('Choose categories');
  await categoryInput.click();
  await page.getByRole('option', { name: 'Fiction', exact: true }).click();
  await page.keyboard.press('Escape');

  // Search within the Fiction filter so prior e2e runs sharing the
  // category don't change page placement.
  await page.getByLabel('Search').fill('Laskar');
  await expect(page.getByText('Laskar Pelangi')).toBeVisible();

  await page.getByLabel('Search').fill('Sapiens');
  await expect(page.getByText('0 results')).toBeVisible();
  await expect(page.getByText('Sapiens')).toBeHidden();
  await expect(page.getByText('Clean Code')).toBeHidden();
});

test('PUB-05 catalog pagination moves forward and back', async ({
  page,
  browser,
}) => {
  // Arrange via UI: three extra books push the catalog past one 12-card
  // page (10 seeded + 3 = 13) — guaranteed from this test's own records
  // alone, regardless of what other specs or runs leave behind.
  const officer = await browser.newContext({ storageState: OFFICER_STATE });
  const officerPage = await officer.newPage();
  for (const label of ['Pagination Book A', 'Pagination Book B', 'Pagination Book C']) {
    await createBookViaUi(officerPage, {
      title: uniqueName(label),
      author: 'E2E Author',
      category: 'Fiction',
      stockTotal: 1,
    });
  }
  await officer.close();

  await page.goto('/catalog');
  await expect(page.getByLabel('Next page')).toBeEnabled();

  const before = await firstCoverTitle(page);

  await page.getByLabel('Next page').click();
  await expect.poll(() => firstCoverTitle(page)).not.toBe(before);

  await page.getByLabel('Previous page').click();
  await expect.poll(() => firstCoverTitle(page)).toBe(before);
});

test('PUB-06 book detail dialog shows metadata and closes', async ({ page }) => {
  await page.goto('/catalog');

  // Scope to the seeded book so e2e records from prior runs don't matter.
  await page.getByLabel('Search').fill('Laskar');

  const card = page
    .locator('[data-slot="card"]', { hasText: 'Laskar Pelangi' })
    .first();
  await card.getByRole('button', { name: 'View' }).click();

  const dialog = page.getByRole('dialog', { name: 'Book Detail' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText('Laskar Pelangi')).toBeVisible();
  await expect(dialog.getByText('Andrea Hirata')).toBeVisible();
  await expect(dialog.getByText('Category')).toBeVisible();
  await expect(dialog.getByText('Fiction')).toBeVisible();
  await expect(dialog.getByText('ISBN')).toBeVisible();
  await expect(dialog.getByText('9789793062792')).toBeVisible();
  await expect(dialog.getByText('Tersedia')).toBeVisible();

  await page.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});

test('PUB-07 unknown route shows the not-found page', async ({ page }) => {
  await page.goto('/does-not-exist');

  await expect(page.getByText('Page not found')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Back to homepage' })
  ).toBeVisible();
});
