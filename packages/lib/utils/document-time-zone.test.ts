import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';

import { DEFAULT_DOCUMENT_DATE_FORMAT } from '../constants/date-formats';
import { DEFAULT_DOCUMENT_TIME_ZONE, TIME_ZONES } from '../constants/time-zones';
import { resolveDocumentTimeZone } from './document-time-zone';

const LEGACY_TIME_ZONES_MISSING_FROM_TZDB = {
  'Africa/Asmera': 'Africa/Asmara',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
  'America/Catamarca': 'America/Argentina/Catamarca',
  'America/Coral_Harbour': 'America/Atikokan',
  'America/Cordoba': 'America/Argentina/Cordoba',
  'America/Godthab': 'America/Nuuk',
  'America/Indianapolis': 'America/Indiana/Indianapolis',
  'America/Jujuy': 'America/Argentina/Jujuy',
  'America/Louisville': 'America/Kentucky/Louisville',
  'America/Mendoza': 'America/Argentina/Mendoza',
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Europe/Kiev': 'Europe/Kyiv',
  'Pacific/Enderbury': 'Pacific/Kanton',
  'Pacific/Ponape': 'Pacific/Pohnpei',
  'Pacific/Truk': 'Pacific/Chuuk',
};

const WINTER = DateTime.fromISO('2026-01-15T12:00:00Z');
const SUMMER = DateTime.fromISO('2026-07-15T12:00:00Z');

const stamp = (instant: DateTime, timeZone: string) => {
  const zoned = instant.setZone(timeZone);

  expect(zoned.isValid).toBe(true);

  return zoned.toFormat(DEFAULT_DOCUMENT_DATE_FORMAT);
};

describe('resolveDocumentTimeZone', () => {
  it('falls back to the default time zone when none is given', () => {
    expect(resolveDocumentTimeZone(undefined)).toBe(DEFAULT_DOCUMENT_TIME_ZONE);
    expect(resolveDocumentTimeZone('')).toBe(DEFAULT_DOCUMENT_TIME_ZONE);
  });

  it('keeps every time zone the tzdb list already accepts', () => {
    for (const timeZone of TIME_ZONES) {
      expect(resolveDocumentTimeZone(timeZone)).toBe(timeZone);
      stamp(SUMMER, timeZone);
    }
  });

  it.each(
    Object.entries(LEGACY_TIME_ZONES_MISSING_FROM_TZDB),
  )('accepts %s and stamps the same date as %s', (legacyTimeZone, currentTimeZone) => {
    expect(TIME_ZONES).not.toContain(legacyTimeZone);
    expect(resolveDocumentTimeZone(legacyTimeZone)).toBe(legacyTimeZone);

    for (const instant of [WINTER, SUMMER]) {
      expect(stamp(instant, legacyTimeZone)).toBe(stamp(instant, currentTimeZone));
    }
  });

  it('stamps Asia/Calcutta in India Standard Time, not UTC', () => {
    expect(stamp(SUMMER, 'Asia/Calcutta')).toBe('2026-07-15 05:30 PM');
  });

  it.each([
    'Not/A_Zone',
    'Asia/Calcuta',
    'Europe/Kyiv2',
    'garbage',
    ' ',
    'Asia/Calcutta ',
  ])('rejects "%s"', (timeZone) => {
    expect(resolveDocumentTimeZone(timeZone)).toBeUndefined();
  });
});
