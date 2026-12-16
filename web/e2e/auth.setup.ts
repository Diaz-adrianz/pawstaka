import { test as setup } from '@playwright/test';
import {
  MEMBER_STATE,
  MEMBER_USERNAME,
  OFFICER_STATE,
  OFFICER_USERNAME,
  SEED_PASSWORD,
} from './support/env';
import { signInViaUi } from './support/ui';

/**
 * Signs the seeded roles in through the real sign-in form and saves
 * storageState per role. Runs once in the `setup` project, before any
 * journey spec.
 */
setup('sign in as member via UI', async ({ page }) => {
  await signInViaUi(page, MEMBER_USERNAME, SEED_PASSWORD);
  await page.context().storageState({ path: MEMBER_STATE });
});

setup('sign in as officer via UI', async ({ page }) => {
  await signInViaUi(page, OFFICER_USERNAME, SEED_PASSWORD);
  await page.context().storageState({ path: OFFICER_STATE });
});
