import { prisma } from '@documenso/prisma';
import { seedPendingDocumentWithFullFields } from '@documenso/prisma/seed/documents';
import { seedUser } from '@documenso/prisma/seed/users';
import { expect, test } from '@playwright/test';
import { FieldType } from '@prisma/client';

import { signSignaturePad } from '../fixtures/signature';

test.describe.configure({ mode: 'parallel', timeout: 60000 });

test('[GITLAW_SIGNING_ASSIST]: fills what is known, places an added signature, stamps the date on completion', async ({
  page,
}) => {
  const { user, team } = await seedUser();
  const { user: signer } = await seedUser();
  const { user: otherSigner } = await seedUser();

  const { recipients } = await seedPendingDocumentWithFullFields({
    owner: user,
    teamId: team.id,
    recipients: [signer, otherSigner],
    fields: [FieldType.SIGNATURE, FieldType.DATE, FieldType.NAME, FieldType.EMAIL, FieldType.SIGNATURE],
  });

  const [{ token, fields }, { fields: otherSignerFields }] = recipients;
  const [firstSignature, date, name, email, secondSignature] = fields;

  const fieldLocator = (fieldId: number) => page.locator(`#field-${fieldId}`);

  await page.goto(`/sign/${token}`);
  await expect(page.getByRole('heading', { name: 'Sign Document' })).toBeVisible();

  await expect(fieldLocator(name.id)).toHaveAttribute('data-inserted', 'true');
  await expect(fieldLocator(name.id)).toContainText(signer.name ?? '');
  await expect(fieldLocator(email.id)).toHaveAttribute('data-inserted', 'true');
  await expect(fieldLocator(date.id)).toHaveAttribute('data-inserted', 'true');
  await expect(fieldLocator(firstSignature.id)).toHaveAttribute('data-inserted', 'false');

  await signSignaturePad(page);

  await expect(fieldLocator(firstSignature.id)).toHaveAttribute('data-inserted', 'true');
  await expect(fieldLocator(secondSignature.id)).toHaveAttribute('data-inserted', 'false');

  await fieldLocator(secondSignature.id).getByRole('button').click();
  await expect(fieldLocator(secondSignature.id)).toHaveAttribute('data-inserted', 'true');

  const dateBeforeCompletion = await prisma.field.findUniqueOrThrow({ where: { id: date.id } });
  expect(dateBeforeCompletion.inserted).toBe(false);

  await page.getByRole('button', { name: 'Complete' }).click();
  await page.locator('#consent-checkbox').click();
  await page.getByRole('button', { name: 'Sign' }).click();
  await page.waitForURL(`/sign/${token}/complete`);

  const dateAfterCompletion = await prisma.field.findUniqueOrThrow({ where: { id: date.id } });
  expect(dateAfterCompletion.inserted).toBe(true);
  expect(dateAfterCompletion.customText).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} (AM|PM)$/);

  const untouchedFields = await prisma.field.findMany({
    where: { id: { in: otherSignerFields.map((field) => field.id) } },
  });

  expect(untouchedFields.map((field) => field.inserted)).toEqual(otherSignerFields.map(() => false));
});

test('[GITLAW_SIGNING_ASSIST]: a signature changed in the panel signs no further field', async ({ page }) => {
  const { user, team } = await seedUser();
  const { user: signer } = await seedUser();

  const { recipients } = await seedPendingDocumentWithFullFields({
    owner: user,
    teamId: team.id,
    recipients: [signer],
    fields: [FieldType.SIGNATURE, FieldType.SIGNATURE],
  });

  const [{ token, fields }] = recipients;
  const [firstSignature, secondSignature] = fields;

  await page.goto(`/sign/${token}`);
  await expect(page.getByRole('heading', { name: 'Sign Document' })).toBeVisible();

  await signSignaturePad(page);
  await expect(page.locator(`#field-${firstSignature.id}`)).toHaveAttribute('data-inserted', 'true');

  await signSignaturePad(page);
  await page.waitForLoadState('networkidle');

  await expect(page.locator(`#field-${secondSignature.id}`)).toHaveAttribute('data-inserted', 'false');
});
