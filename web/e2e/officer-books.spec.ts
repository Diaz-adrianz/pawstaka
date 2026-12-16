import { test, expect } from '@playwright/test';
import {
  borrowViaUi,
  confirmYes,
  createBookViaUi,
  createMemberViaUi,
  expectToast,
  returnViaUi,
  rowAction,
  searchList,
  uniqueName,
  updateStockViaUi,
} from './support/ui';

/* Officer: books, stock, and covers. Runs with the `officer` storage state. */

const AUTHOR = 'E2E Author';
const CATEGORY = 'Fiction';

/** Create a fresh book with no loans, safe to archive/delete. */
async function createIsolatedBook(
  page: Parameters<typeof createBookViaUi>[0],
  stockTotal = 3,
  label = 'Book'
): Promise<string> {
  const title = uniqueName(label);
  await createBookViaUi(page, {
    title,
    author: AUTHOR,
    category: CATEGORY,
    stockTotal,
    price: 1000,
    finePrice: 500,
  });
  return title;
}

test('OB-01 books list shows seeded books with price columns', async ({
  page,
}) => {
  await page.goto('/officer/library/books');

  await expect(page.getByRole('heading', { name: 'Books' })).toBeVisible();
  await expect(
    page.getByRole('columnheader', { name: 'Price / day' })
  ).toBeVisible();
  await expect(
    page.getByRole('columnheader', { name: 'Fine price' })
  ).toBeVisible();

  // Scope to a seeded book; e2e records share the list, so page-1
  // placement of any specific title is not guaranteed.
  await searchList(page, 'Laskar');
  const row = page.getByRole('row', { name: 'Laskar Pelangi' });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Andrea Hirata');
  await expect(row).toContainText('Fiction');
});

test('OB-02 create book with stock; available equals total', async ({
  page,
}) => {
  const title = await createIsolatedBook(page, 3, 'Create Book');

  await page.goto('/officer/library/stock');
  await searchList(page, title);
  await expect(page.getByRole('row', { name: title })).toContainText(
    '3 / 3 available'
  );
});

test('OB-03 create book validation blocks invalid input', async ({ page }) => {
  await page.goto('/officer/library/books');
  await page.getByRole('button', { name: 'Create book' }).click();

  const dialog = page.getByRole('dialog', { name: 'Create Book' });
  await expect(dialog).toBeVisible();

  // Empty form: no request can be sent.
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();

  // Empty title shows its inline error once touched and changed.
  const titleInput = dialog.getByLabel('Title', { exact: true });
  await titleInput.fill('temporary');
  await titleInput.clear();
  await expect(dialog.getByText('Title is required')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();

  // A valid form becomes submittable.
  await dialog.getByLabel('Title', { exact: true }).fill(uniqueName('Valid'));
  await dialog.getByLabel('Author').fill(AUTHOR);
  await dialog.getByLabel('Category').click();
  await page
    .getByRole('option', { name: CATEGORY, exact: true })
    .first()
    .click();
  await dialog.getByLabel('Stock').fill('3');
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeEnabled();

  // Bad pages invalidates it again, still without a request.
  await dialog.getByLabel('Pages').fill('-5');
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();

  await dialog.getByLabel('Pages').fill('120');
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeEnabled();
});

test('OB-04 edit book updates the row', async ({ page }) => {
  const title = await createIsolatedBook(page, 2, 'Edit Book');

  await searchList(page, title);
  await rowAction(page, title, 'Edit');

  const dialog = page.getByRole('dialog', { name: 'Edit Book' });
  // Wait for server values to bind before editing.
  await expect(dialog.getByLabel('Title', { exact: true })).toHaveValue(title);
  await dialog.getByLabel('Price (per day)').fill('2500');
  await dialog.getByRole('button', { name: 'Save' }).click();

  await expectToast(page, 'Book edited');
  await expect(page.getByRole('row', { name: title })).toContainText('Rp');
});

test('OB-05 update stock raises availability by the same delta', async ({
  page,
}) => {
  const title = await createIsolatedBook(page, 5, 'Stock Book');

  await updateStockViaUi(page, title, 5, 8);
  await expectToast(page, 'Book stock updated');

  await page.goto('/officer/library/stock');
  await searchList(page, title);
  await expect(page.getByRole('row', { name: title })).toContainText(
    '8 / 8 available'
  );
});

test('OB-06 update stock below borrowed copies is rejected', async ({ page }) => {
  const member = uniqueName('Stock Member');
  const title = await createIsolatedBook(page, 3, 'Borrowed Stock Book');

  await createMemberViaUi(page, { name: member });
  await borrowViaUi(page, member, title); // 2 of 3 left

  await page.goto('/officer/library/stock');
  await searchList(page, title);
  await rowAction(page, title, 'Update stock');

  const dialog = page.getByRole('dialog', { name: 'Update Book Stock' });
  const stockInput = dialog.getByLabel('Stock');
  await expect(stockInput).toHaveValue('3');
  await expect(
    dialog.getByText('Total stock cannot go below on borrowed count.')
  ).toBeVisible();

  // The dialog enforces the borrowed-count floor with a native min
  // guard; the server 409 is a second line of defense behind it.
  await stockInput.fill('0');
  await expect(stockInput).toHaveAttribute('min', '1');

  // Submission is blocked: no success toast, dialog stays open.
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeVisible();
  await expect(
    page.locator('[data-sonner-toast]', { hasText: 'Book stock updated' })
  ).toHaveCount(0);

  // Close and confirm the stock is untouched.
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('row', { name: title })).toContainText(
    '2 / 3 available'
  );
});

test('OB-07 archive is blocked while a book has active loans', async ({
  page,
}) => {
  const member = uniqueName('Archive Member');
  const title = await createIsolatedBook(page, 2, 'Active Loan Book');

  await createMemberViaUi(page, { name: member });
  await borrowViaUi(page, member, title);

  await page.goto('/officer/library/books');
  await searchList(page, title);
  await rowAction(page, title, 'Remove');
  await confirmYes(page, 'Remove book?');

  await expectToast(page, 'Book still has active loans.');
  await expect(page.getByRole('row', { name: title })).toBeVisible();
});

test('OB-08 archive and restore move a book through trash', async ({
  page,
}) => {
  const title = await createIsolatedBook(page, 1, 'Trash Book');

  await page.goto('/officer/library/books');
  await searchList(page, title);

  // Archive.
  await rowAction(page, title, 'Remove');
  await confirmYes(page, 'Remove book?');
  await expectToast(page, 'Book removed');
  await expect(page.getByRole('row', { name: title })).toHaveCount(0);

  // Trash tab shows it; restore brings it back.
  await page.getByRole('tab', { name: 'Trash' }).click();
  await searchList(page, title);
  await rowAction(page, title, 'Restore');
  await confirmYes(page, 'Restore book?');
  await expectToast(page, 'Book restored');

  await page.getByRole('tab', { name: 'Active' }).click();
  await searchList(page, title);
  await expect(page.getByRole('row', { name: title })).toBeVisible();
});

test('OB-09 hard delete is blocked with loan history', async ({ page }) => {
  const member = uniqueName('Delete Member');
  const title = await createIsolatedBook(page, 2, 'History Book');

  await createMemberViaUi(page, { name: member });
  await borrowViaUi(page, member, title);
  await returnViaUi(page, title); // returned — archivable, history kept

  await page.goto('/officer/library/books');
  await searchList(page, title);
  await rowAction(page, title, 'Remove');
  await confirmYes(page, 'Remove book?');
  await expectToast(page, 'Book removed');

  await page.getByRole('tab', { name: 'Trash' }).click();
  await searchList(page, title);
  await rowAction(page, title, 'Delete');
  await confirmYes(page, 'Delete book?');

  await expectToast(page, 'Book still has active loans.');
  await expect(page.getByRole('row', { name: title })).toBeVisible();
});

test('OB-10 hard delete removes a book without loans', async ({ page }) => {
  const title = await createIsolatedBook(page, 1, 'Deletable Book');

  await page.goto('/officer/library/books');
  await searchList(page, title);
  await rowAction(page, title, 'Remove');
  await confirmYes(page, 'Remove book?');
  await expectToast(page, 'Book removed');

  await page.getByRole('tab', { name: 'Trash' }).click();
  await searchList(page, title);
  await rowAction(page, title, 'Delete');
  await confirmYes(page, 'Delete book?');
  await expectToast(page, 'Book deleted');
  await expect(page.getByRole('row', { name: title })).toHaveCount(0);
});

test('OB-11 books search, category filter, sort, and pagination', async ({
  page,
}) => {
  const prefix = Date.now().toString(36);
  const first = `e2e ${prefix} Sort A`;
  const second = `e2e ${prefix} Sort B`;

  await createBookViaUi(page, {
    title: first,
    author: AUTHOR,
    category: CATEGORY,
    stockTotal: 1,
  });
  await createBookViaUi(page, {
    title: second,
    author: AUTHOR,
    category: CATEGORY,
    stockTotal: 1,
  });

  await page.goto('/officer/library/books');

  // Search narrows to exactly the two books.
  await searchList(page, `e2e ${prefix}`);
  await expect(page.getByRole('row', { name: `e2e ${prefix} Sort A` })).toBeVisible();
  await expect(page.getByRole('row', { name: `e2e ${prefix} Sort B` })).toBeVisible();
  await expect(
    page.getByRole('row', { name: 'Laskar Pelangi' })
  ).toHaveCount(0);

  // Sort by title: A before B.
  await page.getByRole('button', { name: 'Title' }).click();
  const rows = page.getByRole('row', { name: `e2e ${prefix}` });
  await expect(rows.nth(0)).toContainText('Sort A');
  await expect(rows.nth(1)).toContainText('Sort B');

  // Category filter keeps our Fiction books and drops a non-fiction one.
  await page.getByPlaceholder('Category').click();
  await page
    .getByRole('option', { name: 'Non-fiction', exact: true })
    .first()
    .click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('row', { name: `e2e ${prefix}` })).toHaveCount(0);

  await page.getByPlaceholder('Category').click();
  await page
    .getByRole('option', { name: CATEGORY, exact: true })
    .first()
    .click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('row', { name: `e2e ${prefix} Sort A` })).toBeVisible();

  // Pagination: seeded catalog plus e2e records exceed one 10-row page.
  // The row numbering restarts at 11 on page 2 (exact match: other cells
  // can legitimately contain "11" inside codes and phone numbers).
  await searchList(page, '');
  await expect(page.getByText(/\d+ total/)).toBeVisible();
  await expect(page.getByLabel('Next page')).toBeEnabled();
  await page.getByLabel('Next page').click();
  await expect(page.getByRole('cell', { name: '11', exact: true })).toBeVisible();
  await page.getByLabel('Previous page').click();
  await expect(page.getByRole('cell', { name: '11', exact: true })).toHaveCount(0);
  await expect(page.getByRole('cell', { name: '1', exact: true })).toBeVisible();
});

test('OB-12 cover upload accepts valid images and rejects bad ones', async ({
  page,
}) => {
  await page.goto('/officer/library/books');
  await page.getByRole('button', { name: 'Create book' }).click();

  const dialog = page.getByRole('dialog', { name: 'Create Book' });
  // The cover control is a button that proxies a hidden file input.
  const coverInput = dialog.locator('input[type="file"]');

  // A tiny valid JPEG is accepted and previewed.
  const jpeg = Buffer.from(
    '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==',
    'base64'
  );
  await coverInput.setInputFiles({
    name: 'cover.jpg',
    mimeType: 'image/jpeg',
    buffer: jpeg,
  });
  await expect(dialog.getByRole('img', { name: 'Cover preview' })).toBeVisible();

  // A non-image file is rejected before any upload.
  await coverInput.setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not an image'),
  });
  await expectToast(page, 'Invalid file type');

  // An oversized file is rejected before any upload.
  const oversized = Buffer.alloc(4 * 1024 * 1024, 1);
  await coverInput.setInputFiles({
    name: 'huge.png',
    mimeType: 'image/png',
    buffer: oversized,
  });
  await expectToast(page, 'Max size 3 MB');

  // The valid cover survives and the book is created with it.
  const title = uniqueName('Cover Book');
  await coverInput.setInputFiles({
    name: 'cover.jpg',
    mimeType: 'image/jpeg',
    buffer: jpeg,
  });
  await dialog.getByLabel('Title', { exact: true }).fill(title);
  await dialog.getByLabel('Author').fill(AUTHOR);
  await dialog.getByLabel('Category').click();
  await page
    .getByRole('option', { name: CATEGORY, exact: true })
    .first()
    .click();
  await dialog.getByLabel('Stock').fill('1');
  await dialog.getByRole('button', { name: 'Save' }).click();

  await expectToast(page, 'Book created');

  // A stored cover renders with a real URL (not the placeholder).
  await searchList(page, title);
  const cover = page
    .getByRole('row', { name: title })
    .getByRole('img', { name: `Cover of ${title}` });
  await expect(cover).toBeVisible();
  await expect(cover).not.toHaveAttribute('src', /placeholder/i);
});

test('OB-13 book detail dialog shows read-only metadata', async ({ page }) => {
  const title = uniqueName('Detail Book');
  await createBookViaUi(page, {
    title,
    author: AUTHOR,
    category: CATEGORY,
    stockTotal: 2,
    price: 1500,
    finePrice: 750,
  });

  await page.goto('/officer/library/books');
  await searchList(page, title);
  await rowAction(page, title, 'View');

  const dialog = page.getByRole('dialog', { name: 'Book Detail' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(title)).toBeVisible();
  await expect(dialog.getByText(AUTHOR)).toBeVisible();
  await expect(dialog.getByText(CATEGORY)).toBeVisible();
  await expect(dialog.getByText('Category')).toBeVisible();
  await expect(dialog.getByText('ISBN')).toBeVisible();
  await expect(dialog.getByText('Jumlah')).toBeVisible();
  await expect(dialog.getByText('Tersedia')).toBeVisible();

  // Read-only: no form controls inside the detail dialog.
  await expect(dialog.getByRole('button', { name: 'Save' })).toHaveCount(0);
});
