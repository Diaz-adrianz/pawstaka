import { test, expect } from '@playwright/test';
import {
  borrowViaUi,
  createBookViaUi,
  createMemberViaUi,
  expectToast,
  returnViaUi,
  rowAction,
  searchList,
  uniqueName,
} from './support/ui';

/* Officer: loans. Runs with the `officer` storage state. */

const AUTHOR = 'E2E Author';

/** A fresh member + borrowable book pair. */
async function arrangeMemberAndBook(
  page: Parameters<typeof createBookViaUi>[0],
  stockTotal = 3
): Promise<{ member: string; book: string }> {
  const member = uniqueName('Loan Member');
  const book = uniqueName('Loan Book');
  await createBookViaUi(page, {
    title: book,
    author: AUTHOR,
    category: 'Fiction',
    stockTotal,
    price: 1000,
    finePrice: 500,
  });
  await createMemberViaUi(page, { name: member });
  return { member, book };
}

/** Formatted data-day value of a day offset from today, in browser tz. */
async function dayOffset(page: import('@playwright/test').Page, days: number) {
  return page.evaluate(
    (offset) =>
      new Date(Date.now() + offset * 86_400_000).toLocaleDateString('en-US'),
    days
  );
}

test('OL-01 borrow flow records the loan and decrements stock', async ({
  page,
}) => {
  const { member, book } = await arrangeMemberAndBook(page, 3);

  await borrowViaUi(page, member, book); // asserts toast + row

  await page.goto('/officer/library/stock');
  await searchList(page, book);
  await expect(page.getByRole('row', { name: book })).toContainText(
    '2 / 3 available'
  );
});

test('OL-02 borrow validation blocks missing and past inputs', async ({
  page,
}) => {
  await page.goto('/officer/library/loans');
  await page.getByRole('button', { name: 'Borrow book' }).click();

  const dialog = page.getByRole('dialog', { name: 'Borrow Book' });
  const submit = dialog.getByRole('button', { name: 'Borrow', exact: true });

  // Missing member and book: no request can be sent.
  await expect(submit).toBeDisabled();

  // A due date of today is rejected inline (yup: strictly after today —
  // same rejection as any past date, and "today" is always rendered in
  // the calendar grid, avoiding month-boundary fragility).
  await dialog.getByLabel('Due date').click();
  const today = await dayOffset(page, 0);
  await page.locator(`[data-day="${today}"]`).click();
  await expect(dialog.getByText('Due date must be after today')).toBeVisible();
  await expect(submit).toBeDisabled();
});

test('OL-03 inactive members are not offered in the borrow dialog', async ({
  page,
}) => {
  const member = uniqueName('Inactive Member');
  await createMemberViaUi(page, { name: member });

  // Deactivate the member through the edit dialog.
  await searchList(page, member);
  await rowAction(page, member, 'Edit');
  const editDialog = page.getByRole('dialog', { name: 'Update Member' });
  await expect(editDialog.getByLabel('Name', { exact: true })).toHaveValue(member);
  await editDialog.getByRole('switch', { name: 'Active' }).click();
  await editDialog.getByRole('button', { name: 'Save' }).click();
  await expectToast(page, 'Member updated');

  // The borrow dialog offers active members only.
  await page.goto('/officer/library/loans');
  await page.getByRole('button', { name: 'Borrow book' }).click();
  const dialog = page.getByRole('dialog', { name: 'Borrow Book' });
  await dialog.getByLabel('Member').fill(member);
  await expect(dialog.getByText('No results found.')).toBeVisible();
});

test('OL-04 out-of-stock books are not offered in the borrow dialog', async ({
  page,
}) => {
  const { member, book } = await arrangeMemberAndBook(page, 1);

  // The single copy is out on loan.
  await borrowViaUi(page, member, book);

  await page.goto('/officer/library/loans');
  await page.getByRole('button', { name: 'Borrow book' }).click();
  const dialog = page.getByRole('dialog', { name: 'Borrow Book' });
  await dialog.getByLabel('Book').fill(book);
  await expect(dialog.getByText('No results found.')).toBeVisible();
});

test('OL-05/06 return on time restores stock and hides the return action', async ({
  page,
}) => {
  const { member, book } = await arrangeMemberAndBook(page, 3);

  await borrowViaUi(page, member, book);
  await returnViaUi(page, book);

  // OL-05: status is Returned and the stock is back.
  await page.goto('/officer/library/loans');
  await searchList(page, book);
  const row = page.getByRole('row', { name: book });
  await expect(row).toBeVisible();
  await expect(row.getByText('Returned', { exact: true })).toBeVisible();

  await page.goto('/officer/library/stock');
  await searchList(page, book);
  await expect(page.getByRole('row', { name: book })).toContainText(
    '3 / 3 available'
  );

  // OL-06: a returned loan offers no second return.
  await page.goto('/officer/library/loans');
  await searchList(page, book);
  await expect(
    page.getByRole('row', { name: book }).getByRole('button', { name: 'Return' })
  ).toHaveCount(0);
});

test('OL-07 loan tabs filter the arranged loan consistently', async ({
  page,
}) => {
  const { member, book } = await arrangeMemberAndBook(page, 2);
  await borrowViaUi(page, member, book);

  await page.goto('/officer/library/loans');
  await searchList(page, book);

  // All and Active show it.
  await expect(page.getByRole('row', { name: book })).toBeVisible();
  await page.getByRole('tab', { name: 'Active' }).click();
  await expect(page.getByRole('row', { name: book })).toBeVisible();

  // Returned and Overdue do not.
  await page.getByRole('tab', { name: 'Returned' }).click();
  await expect(page.getByRole('row', { name: book })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Overdue' }).click();
  await expect(page.getByRole('row', { name: book })).toHaveCount(0);
});
