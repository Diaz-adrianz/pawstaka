import { test, expect } from '@playwright/test';
import {
  confirmYes,
  createBookViaUi,
  createCategoryViaUi,
  expectToast,
  rowAction,
  searchList,
  uniqueName,
} from './support/ui';

/* Officer: categories. Runs with the `officer` storage state. */

test('OC-01 categories list and create', async ({ page }) => {
  const name = uniqueName('Category');

  await page.goto('/officer/library/categories');
  await expect(page.getByRole('heading', { name: 'Categories' })).toBeVisible();

  await page.getByRole('button', { name: 'Create category' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create Category' });
  await dialog.getByLabel('Name', { exact: true }).fill(name);
  await dialog.getByLabel('Description').fill('E2E category description');
  await dialog.getByRole('button', { name: 'Save' }).click();

  await expectToast(page, 'Category created');
  await expect(page.getByRole('row', { name })).toContainText(
    'E2E category description'
  );
});

test('OC-02 category validation blocks an empty name', async ({ page }) => {
  await page.goto('/officer/library/categories');
  await page.getByRole('button', { name: 'Create category' }).click();

  const dialog = page.getByRole('dialog', { name: 'Create Category' });

  // Empty form: no request can be sent.
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();

  // Touched-then-cleared name shows its inline error.
  const nameInput = dialog.getByLabel('Name', { exact: true });
  await nameInput.fill('temporary');
  await nameInput.clear();
  await expect(dialog.getByText('Name is required')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
});

test('OC-03 edit category updates the row', async ({ page }) => {
  const name = uniqueName('Edit Category');
  await createCategoryViaUi(page, { name });

  await searchList(page, name);
  await rowAction(page, name, 'Edit');

  const dialog = page.getByRole('dialog', { name: 'Update Category' });
  const nameInput = dialog.getByLabel('Name', { exact: true });
  await expect(nameInput).toHaveValue(name);
  const renamed = `${name} Renamed`;
  await nameInput.fill(renamed);
  await dialog.getByRole('button', { name: 'Save' }).click();

  await expectToast(page, 'Category updated');
  await expect(page.getByRole('row', { name: renamed })).toBeVisible();
});

test('OC-04 archive is blocked while the category has books', async ({
  page,
}) => {
  const category = uniqueName('Blocked Category');
  const book = uniqueName('Blocked Category Book');

  await createCategoryViaUi(page, { name: category });
  await createBookViaUi(page, {
    title: book,
    author: 'E2E Author',
    category,
    stockTotal: 1,
  });

  await page.goto('/officer/library/categories');
  await searchList(page, category);
  await rowAction(page, category, 'Remove');
  await confirmYes(page, 'Remove category?');

  await expectToast(page, 'Category still has books.');
  await expect(page.getByRole('row', { name: category })).toBeVisible();
});

test('OC-05 archive and restore an empty category', async ({ page }) => {
  const name = uniqueName('Trash Category');
  await createCategoryViaUi(page, { name });

  await page.goto('/officer/library/categories');
  await searchList(page, name);
  await rowAction(page, name, 'Remove');
  await confirmYes(page, 'Remove category?');
  await expectToast(page, 'Category removed');
  await expect(page.getByRole('row', { name })).toHaveCount(0);

  await page.getByRole('tab', { name: 'Trash' }).click();
  await searchList(page, name);
  await rowAction(page, name, 'Restore');
  await confirmYes(page, 'Restore category?');
  await expectToast(page, 'Category restored');

  await page.getByRole('tab', { name: 'Active' }).click();
  await searchList(page, name);
  await expect(page.getByRole('row', { name })).toBeVisible();
});

test('OC-06 hard delete is blocked by trashed books too', async ({ page }) => {
  const category = uniqueName('History Category');
  const book = uniqueName('History Category Book');

  await createCategoryViaUi(page, { name: category });
  await createBookViaUi(page, {
    title: book,
    author: 'E2E Author',
    category,
    stockTotal: 1,
  });

  // Archive the book; the category still owns it in soft-deleted form.
  await page.goto('/officer/library/books');
  await searchList(page, book);
  await rowAction(page, book, 'Remove');
  await confirmYes(page, 'Remove book?');
  await expectToast(page, 'Book removed');

  // Archive the now bookless-looking category.
  await page.goto('/officer/library/categories');
  await searchList(page, category);
  await rowAction(page, category, 'Remove');
  await confirmYes(page, 'Remove category?');
  await expectToast(page, 'Category removed');

  // Hard delete must still be blocked by the trashed book.
  await page.getByRole('tab', { name: 'Trash' }).click();
  await searchList(page, category);
  await rowAction(page, category, 'Delete');
  await confirmYes(page, 'Delete category?');

  await expectToast(page, 'Category still has books.');
  await expect(page.getByRole('row', { name: category })).toBeVisible();
});

test('OC-07 hard delete removes an empty category', async ({ page }) => {
  const name = uniqueName('Deletable Category');
  await createCategoryViaUi(page, { name });

  await page.goto('/officer/library/categories');
  await searchList(page, name);
  await rowAction(page, name, 'Remove');
  await confirmYes(page, 'Remove category?');
  await expectToast(page, 'Category removed');

  await page.getByRole('tab', { name: 'Trash' }).click();
  await searchList(page, name);
  await rowAction(page, name, 'Delete');
  await confirmYes(page, 'Delete category?');
  await expectToast(page, 'Category deleted');
  await expect(page.getByRole('row', { name })).toHaveCount(0);
});

test('OC-08 categories search and pagination', async ({ page }) => {
  const prefix = Date.now().toString(36);

  for (let i = 1; i <= 6; i++) {
    await createCategoryViaUi(page, { name: `e2e ${prefix} Cat ${i}` });
  }

  await page.goto('/officer/library/categories');

  // Search narrows to the six created categories.
  await searchList(page, `e2e ${prefix}`);
  await expect(page.getByText('6 results')).toBeVisible();
  await expect(page.getByRole('row', { name: 'Fiction' })).toHaveCount(0);
  await expect(page.getByRole('row', { name: `e2e ${prefix} Cat 6` })).toBeVisible();

  // Seeded categories plus e2e records exceed one 10-row page.
  await searchList(page, '');
  await expect(page.getByLabel('Next page')).toBeEnabled();
  await page.getByLabel('Next page').click();
  await expect(page.getByRole('cell', { name: '11', exact: true })).toBeVisible();
  await page.getByLabel('Previous page').click();
  await expect(page.getByRole('cell', { name: '1', exact: true })).toBeVisible();
});
