import type { Page } from '@playwright/test';

/** Taps a signing field, unless the page already filled it for the signer. */
export const insertFieldUnlessFilled = async (page: Page, fieldId: number) => {
  const field = page.locator(`#field-${fieldId}`);

  // The page fills fields in the background; a tap on a filled field would clear it.
  await page.waitForLoadState('networkidle');
  await field.waitFor();

  if ((await field.getAttribute('data-inserted')) === 'true') {
    return;
  }

  await field.getByRole('button').click();
};
