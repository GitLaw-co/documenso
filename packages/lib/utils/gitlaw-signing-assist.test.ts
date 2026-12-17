import { type Field, FieldType } from '@prisma/client';
import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';

import {
  getGitlawKnownValues,
  getGitlawPendingFields,
  getGitlawSignatureFieldToPlace,
  prefillGitlawDateFields,
} from './gitlaw-signing-assist';

const SIGNER = 7;
const OTHER_SIGNER = 8;

let nextId = 1;

const field = (type: FieldType, overrides: Partial<Field> = {}) =>
  ({
    id: nextId++,
    type,
    recipientId: SIGNER,
    inserted: false,
    customText: '',
    fieldMeta: null,
    page: 1,
    positionY: 10,
    ...overrides,
  }) as Field;

describe('prefillGitlawDateFields', () => {
  const now = DateTime.fromISO('2026-12-10T21:30:00Z');

  it("shows the signer's empty date field as filled, in the document's zone and format", () => {
    const [date] = prefillGitlawDateFields(
      [field(FieldType.DATE)],
      SIGNER,
      {
        timezone: 'Africa/Nairobi',
        dateFormat: 'yyyy-MM-dd',
      },
      now,
    );

    expect(date).toMatchObject({
      inserted: true,
      customText: '2026-12-11',
      fieldMeta: { type: 'date', readOnly: true },
    });
  });

  it('uses the default zone and format when the document has none', () => {
    const [date] = prefillGitlawDateFields([field(FieldType.DATE)], SIGNER, null, now);

    expect(date.customText).toBe('2026-12-10 09:30 PM');
  });

  it("leaves another signer's date, a date already stamped, and other field types alone", () => {
    const fields = [
      field(FieldType.DATE, { recipientId: OTHER_SIGNER }),
      field(FieldType.DATE, { inserted: true, customText: '2026-12-01 10:00 AM' }),
      field(FieldType.NAME),
    ];

    expect(prefillGitlawDateFields(fields, SIGNER, null, now)).toEqual(fields);
  });
});

describe('getGitlawKnownValues', () => {
  const known = { fullName: ' Ada Signer ', email: 'ada@example.test' };

  it("gives the signer's empty name and email fields the values already known", () => {
    const name = field(FieldType.NAME);
    const email = field(FieldType.EMAIL);

    expect(getGitlawKnownValues([name, email], SIGNER, known)).toEqual([
      { fieldId: name.id, value: 'Ada Signer' },
      { fieldId: email.id, value: 'ada@example.test' },
    ]);
  });

  it('skips a field that is filled, belongs to another signer, or needs the signer to act', () => {
    const fields = [
      field(FieldType.NAME, { inserted: true }),
      field(FieldType.EMAIL, { recipientId: OTHER_SIGNER }),
      field(FieldType.SIGNATURE),
      field(FieldType.INITIALS),
      field(FieldType.TEXT),
    ];

    expect(getGitlawKnownValues(fields, SIGNER, known)).toEqual([]);
  });

  it('skips a name field when the name is blank', () => {
    expect(getGitlawKnownValues([field(FieldType.NAME)], SIGNER, { fullName: '  ', email: '' })).toEqual([]);
  });
});

describe('getGitlawPendingFields', () => {
  it("lists the signer's empty required fields in reading order, without dates", () => {
    const later = field(FieldType.SIGNATURE, { page: 2, positionY: 5 });
    const first = field(FieldType.INITIALS, { page: 1, positionY: 40 });

    const fields = [
      later,
      field(FieldType.DATE),
      first,
      field(FieldType.SIGNATURE, { inserted: true }),
      field(FieldType.SIGNATURE, { recipientId: OTHER_SIGNER }),
      field(FieldType.TEXT, { fieldMeta: { type: 'text', required: false } }),
    ];

    expect(getGitlawPendingFields(fields, SIGNER).map(({ id }) => id)).toEqual([first.id, later.id]);
  });
});

describe('getGitlawSignatureFieldToPlace', () => {
  it("returns the signer's first empty signature field while none is signed", () => {
    const later = field(FieldType.SIGNATURE, { page: 2 });
    const first = field(FieldType.SIGNATURE, { page: 1 });

    const fields = [later, field(FieldType.INITIALS), first, field(FieldType.SIGNATURE, { recipientId: OTHER_SIGNER })];

    expect(getGitlawSignatureFieldToPlace(fields, SIGNER)?.id).toBe(first.id);
  });

  it('returns nothing once the signer has a signed signature field', () => {
    const fields = [field(FieldType.SIGNATURE, { inserted: true }), field(FieldType.SIGNATURE, { page: 2 })];

    expect(getGitlawSignatureFieldToPlace(fields, SIGNER)).toBeUndefined();
  });

  it("ignores another signer's signed signature field", () => {
    const mine = field(FieldType.SIGNATURE);
    const fields = [field(FieldType.SIGNATURE, { recipientId: OTHER_SIGNER, inserted: true }), mine];

    expect(getGitlawSignatureFieldToPlace(fields, SIGNER)?.id).toBe(mine.id);
  });
});
