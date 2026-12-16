import { test, expect } from '@playwright/test';
import { MEMBER_USERNAME, OFFICER_STATE, SEED_PASSWORD } from './support/env';
import {
  borrowViaUi,
  createBookViaUi,
  createMemberViaUi,
  searchList,
  signInViaUi,
  uniqueName,
} from './support/ui';

/* Member: my-loans journeys. Runs with the `member` storage state. */

/**
 * Fixed-name member linked to the seeded `member` user. `members.userId`
 * is unique, so repeated runs reuse the same record — found via the
 * members search — instead of failing on a second link.
 */
const LINKED_MEMBER = 'E2E Library Linked Member';

test('MEM-01 my loans requires sign-in and redirects back', async ({
  browser,
}) => {
  // Explicitly empty storage state: browser.newContext() alone inherits the
  // project's authenticated storage state from the config.
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
  });
  const page = await context.newPage();

  await page.goto('/loans');
  await expect(page).toHaveURL(/\/auth\/signin/);
  await expect(page.getByLabel('Username or email')).toBeVisible();

  await signInViaUi(page, MEMBER_USERNAME, SEED_PASSWORD);
  await expect(page).toHaveURL(/\/loans$/);

  await context.close();
});

test('MEM-02/03 my loans lists this member’s loans only', async ({
  page,
  browser,
}) => {
  // Arrange entirely through the officer UI.
  const officer = await browser.newContext({ storageState: OFFICER_STATE });
  const officerPage = await officer.newPage();

  await officerPage.goto('/officer/library/members');
  await searchList(officerPage, LINKED_MEMBER);

  // `members.userId` is unique: reuse the linked member when it exists,
  // create it exactly once otherwise. Key on the row with a bounded
  // retry — it only renders after the debounced, filtered refetch —
  // never on the "N results" text, which mounts before the debounce
  // fires and still shows the unfiltered count.
  let linkedExists = true;
  try {
    await expect(
      officerPage.getByRole('row', { name: LINKED_MEMBER })
    ).toBeVisible({ timeout: 5_000 });
  } catch {
    linkedExists = false;
  }
  if (!linkedExists) {
    await createMemberViaUi(officerPage, {
      name: LINKED_MEMBER,
      user: MEMBER_USERNAME,
    });
  }

  const ownBook = uniqueName('Member Loan Book');
  const otherBook = uniqueName('Other Member Book');
  const otherMember = uniqueName('Isolation Member');

  await createBookViaUi(officerPage, {
    title: ownBook,
    author: 'E2E Author',
    category: 'Fiction',
    stockTotal: 2,
  });
  await createBookViaUi(officerPage, {
    title: otherBook,
    author: 'E2E Author',
    category: 'Fiction',
    stockTotal: 2,
  });
  await createMemberViaUi(officerPage, { name: otherMember });

  await borrowViaUi(officerPage, LINKED_MEMBER, ownBook);
  await borrowViaUi(officerPage, otherMember, otherBook);
  await officer.close();

  // Assert as the member.
  await page.goto('/loans');

  // MEM-02: the arranged loan is listed with its columns.
  for (const header of [
    'Book',
    'Borrowed',
    'Due',
    'Cost',
    'Status',
    'Returned',
  ]) {
    await expect(page.getByRole('columnheader', { name: header })).toBeVisible();
  }
  const row = page.getByRole('row', { name: ownBook });
  await expect(row).toBeVisible();
  await expect(row).toContainText(ownBook);
  await expect(row.getByText('Active', { exact: true })).toBeVisible();

  // MEM-03: another member’s loan is not shown.
  await expect(page.getByRole('row', { name: otherBook })).toHaveCount(0);
});

test('MEM-04 my loans empty state for a user without loans', async ({
  browser,
}) => {
  // The officer user has no linked member record, so /loans is
  // deterministically empty for it — on any run, against any data.
  const context = await browser.newContext({ storageState: OFFICER_STATE });
  const page = await context.newPage();

  await page.goto('/loans');
  await expect(page.getByText('No loans found.')).toBeVisible();

  await context.close();
});

test('MEM-05 member sees no officer portal or loan actions', async ({
  page,
}) => {
  await page.goto('/loans');

  // No officer-side loan controls on the member page.
  await expect(
    page.getByRole('button', { name: 'Borrow book' })
  ).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Return' })).toHaveCount(0);

  // The officer portal is off-limits: redirected back home.
  await page.goto('/officer');
  await expect(page).not.toHaveURL(/\/officer/);
  await expect(
    page.getByRole('button', { name: 'Create book' })
  ).toHaveCount(0);
});
