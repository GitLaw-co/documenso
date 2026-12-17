import { isSignatureFieldType } from '@documenso/prisma/guards/is-signature-field';
import { type Field, FieldType } from '@prisma/client';
import { DateTime } from 'luxon';

import { DEFAULT_DOCUMENT_DATE_FORMAT } from '../constants/date-formats';
import { DEFAULT_DOCUMENT_TIME_ZONE } from '../constants/time-zones';
import { isFieldUnsignedAndRequired } from './advanced-fields-helpers';
import { sortFieldsByPosition } from './fields';

type DateMeta = { timezone?: string | null; dateFormat?: string | null };

/** Display only: the server stamps the real date when the recipient completes the document. */
export const prefillGitlawDateFields = <T extends Field>(
  fields: T[],
  recipientId: number,
  meta: DateMeta | null | undefined,
  now: DateTime = DateTime.now(),
): T[] => {
  const formattedDate = now
    .setZone(meta?.timezone ?? DEFAULT_DOCUMENT_TIME_ZONE)
    .toFormat(meta?.dateFormat ?? DEFAULT_DOCUMENT_DATE_FORMAT);

  return fields.map((field) => {
    if (field.type !== FieldType.DATE || field.inserted || field.recipientId !== recipientId) {
      return field;
    }

    return {
      ...field,
      customText: formattedDate,
      inserted: true,
      fieldMeta: {
        type: 'date',
        ...(typeof field.fieldMeta === 'object' ? field.fieldMeta : {}),
        readOnly: true,
      },
    };
  });
};

export type GitlawKnownValue = { fieldId: number; value: string };

/** The recipient's empty name and email fields, with the value GitLaw already knows for each. */
export const getGitlawKnownValues = (
  fields: Field[],
  recipientId: number,
  known: { fullName: string; email: string },
): GitlawKnownValue[] => {
  const valueByType: Partial<Record<FieldType, string>> = {
    [FieldType.NAME]: known.fullName.trim(),
    [FieldType.EMAIL]: known.email.trim(),
  };

  return fields.flatMap((field) => {
    const value = valueByType[field.type];

    if (field.inserted || field.recipientId !== recipientId || !value) {
      return [];
    }

    return [{ fieldId: field.id, value }];
  });
};

/** The recipient's required empty fields that need the signer, in reading order. */
export const getGitlawPendingFields = (fields: Field[], recipientId: number): Field[] => {
  return sortFieldsByPosition(
    fields.filter(
      (field) =>
        field.recipientId === recipientId && field.type !== FieldType.DATE && isFieldUnsignedAndRequired(field),
    ),
  );
};

/** Only while the recipient has no signed signature field: a changed signature must not sign a second field. */
export const getGitlawSignatureFieldToPlace = (fields: Field[], recipientId: number): Field | undefined => {
  const hasSignedSignatureField = fields.some(
    (field) => field.recipientId === recipientId && isSignatureFieldType(field.type) && field.inserted,
  );

  if (hasSignedSignatureField) {
    return undefined;
  }

  return getGitlawPendingFields(fields, recipientId).find((field) => isSignatureFieldType(field.type));
};
