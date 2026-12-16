import { expect, type Page } from '@playwright/test';
import { E2E_WEB_URL } from './env';

/**
 * Pure-UI helpers. Every function drives the same dialogs a human would;
 * none of them make network calls of their own.
 */

/* ------------------------------------------------------------------ */
/* Naming                                                              */
/* ------------------------------------------------------------------ */

/**
 * Unique record name: `e2e-<timestamp>-<rand> <label>`.
 * Tests assert only on rows they created.
 */
export function uniqueName(label: string): string {
  const suffix = Math.random().toString(36).slice(2, 7);
  return `e2e-${Date.now()}-${suffix} ${label}`;
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export async function signInViaUi(
  page: Page,
  username: string,
  password: string
): Promise<void> {
  // Do not re-navigate when already on the sign-in page: the URL may carry
  // a ?redirect= parameter that must survive the sign-in.
  if (!page.url().includes('/auth/signin')) await page.goto('/auth/signin');
  await page.getByLabel('Username or email').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();

  // The "My loans" hero link only renders for authenticated users.
  await expect(page.getByRole('link', { name: 'My loans' })).toBeVisible();
}

/* ------------------------------------------------------------------ */
/* Generic widgets                                                     */
/* ------------------------------------------------------------------ */

export async function expectToast(page: Page, text: string): Promise<void> {
  await expect(
    page.locator('[data-sonner-toast]', { hasText: text }).first()
  ).toBeVisible();
}

export async function confirmYes(page: Page, title: string): Promise<void> {
  const dialog = page.getByRole('alertdialog', { name: title });
  await dialog.getByRole('button', { name: 'Yes' }).click();
}

/**
 * Type into a single-select combobox field and pick an option by label.
 *
 * Options match exactly by default: role names match by substring, so an
 * exact search for "Fiction" would otherwise also hit "Non-fiction" and
 * depend on unspecified DB row order. The user combobox is the exception
 * (options render avatar initials + username, e.g. "M member").
 */
export async function pickCombobox(
  page: Page,
  fieldLabel: string,
  searchText: string,
  optionText: string,
  { exact = true }: { exact?: boolean } = {}
): Promise<void> {
  const input = page.getByLabel(fieldLabel, { exact: true });
  await input.click();
  await input.fill(searchText);
  await page
    .getByRole('option', { name: optionText, exact })
    .first()
    .click();
}

/** Fill a debounced list search box. */
export async function searchList(page: Page, text: string): Promise<void> {
  await page.getByLabel('Search').fill(text);
}

/** Icon-only row action, addressed by its aria-label. */
export async function rowAction(
  page: Page,
  rowName: string,
  action: string
): Promise<void> {
  await page
    .getByRole('row', { name: rowName })
    .getByRole('button', { name: action })
    .click();
}

/* ------------------------------------------------------------------ */
/* Library arrangement                                                 */
/* ------------------------------------------------------------------ */

export async function createCategoryViaUi(
  page: Page,
  values: { name: string; description?: string }
): Promise<void> {
  await page.goto('/officer/library/categories');
  await page.getByRole('button', { name: 'Create category' }).click();

  const dialog = page.getByRole('dialog', { name: 'Create Category' });
  await dialog.getByLabel('Name', { exact: true }).fill(values.name);
  if (values.description)
    await dialog.getByLabel('Description').fill(values.description);
  await dialog.getByRole('button', { name: 'Save' }).click();

  await expectToast(page, 'Category created');
  await expect(page.getByRole('row', { name: values.name })).toBeVisible();
}

export async function createBookViaUi(
  page: Page,
  values: {
    title: string;
    author: string;
    category: string;
    stockTotal: number;
    price?: number;
    finePrice?: number;
  }
): Promise<void> {
  await page.goto('/officer/library/books');
  await page.getByRole('button', { name: 'Create book' }).click();

  const dialog = page.getByRole('dialog', { name: 'Create Book' });
  await dialog.getByLabel('Title', { exact: true }).fill(values.title);
  await dialog.getByLabel('Author').fill(values.author);
  await pickCombobox(page, 'Category', values.category, values.category);
  await dialog.getByLabel('Stock').fill(String(values.stockTotal));
  if (values.price !== undefined)
    await dialog.getByLabel('Price (per day)').fill(String(values.price));
  if (values.finePrice !== undefined)
    await dialog.getByLabel('Fine price').fill(String(values.finePrice));
  await dialog.getByRole('button', { name: 'Save' }).click();

  await expectToast(page, 'Book created');
  await expect(page.getByRole('row', { name: values.title })).toBeVisible();
}

export async function createMemberViaUi(
  page: Page,
  values: { name: string; user?: string; active?: boolean }
): Promise<void> {
  await page.goto('/officer/library/members');
  await page.getByRole('button', { name: 'Create member' }).click();

  const dialog = page.getByRole('dialog', { name: 'Create Member' });
  await dialog.getByLabel('Name', { exact: true }).fill(values.name);
  if (values.user)
    await pickCombobox(page, 'User', values.user, values.user, {
      exact: false, // options render avatar initials + username
    });
  await dialog.getByRole('button', { name: 'Save' }).click();

  await expectToast(page, 'Member created');
  await expect(page.getByRole('row', { name: values.name })).toBeVisible();
}

/** Borrow a book for a member. The due date defaults to +7 days. */
export async function borrowViaUi(
  page: Page,
  memberName: string,
  bookTitle: string
): Promise<void> {
  await page.goto('/officer/library/loans');
  await page.getByRole('button', { name: 'Borrow book' }).click();

  const dialog = page.getByRole('dialog', { name: 'Borrow Book' });
  await pickCombobox(page, 'Member', memberName, memberName);
  await pickCombobox(page, 'Book', bookTitle, bookTitle);
  await dialog.getByRole('button', { name: 'Borrow', exact: true }).click();

  await expectToast(page, 'Book borrowed');
  await expect(page.getByRole('row', { name: bookTitle })).toBeVisible();
}

export async function returnViaUi(page: Page, bookTitle: string): Promise<void> {
  await page.goto('/officer/library/loans');
  await rowAction(page, bookTitle, 'Return');
  await confirmYes(page, 'Return book?');

  await expectToast(page, 'Book returned');
}

/** Open "Update Book Stock" on the stock page and set a new total. */
export async function updateStockViaUi(
  page: Page,
  bookTitle: string,
  currentStock: number,
  nextStock: number
): Promise<void> {
  await page.goto('/officer/library/stock');
  await searchList(page, bookTitle);
  await rowAction(page, bookTitle, 'Update stock');

  const dialog = page.getByRole('dialog', { name: 'Update Book Stock' });
  const stockInput = dialog.getByLabel('Stock');
  // The form binds server values once the book loads; only after the
  // input shows the current stock is a fill guaranteed to stick.
  await expect(stockInput).toHaveValue(String(currentStock));
  await stockInput.fill(String(nextStock));
  await dialog.getByRole('button', { name: 'Save' }).click();
}

export { E2E_WEB_URL };
