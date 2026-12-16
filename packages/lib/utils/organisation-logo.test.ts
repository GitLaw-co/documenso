import { describe, expect, it } from 'vitest';

import { isSquareLogo } from './organisation-logo';

describe('isSquareLogo', () => {
  it.each([
    [149, 100, true],
    [150, 100, false],
    [1600, 186, false],
    [0, 0, false],
  ])('%ix%i is square: %s', (width, height, expected) => {
    expect(isSquareLogo(width, height)).toBe(expected);
  });
});
