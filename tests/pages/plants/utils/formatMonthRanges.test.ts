import { describe, expect, it } from 'vitest';

import { formatMonthRanges } from '../../../../src/pages/plants/utils/formatMonthRanges';

describe('formatMonthRanges', () => {
  it.each([
    ['no months', [], ''],
    ['one month', [3], 'marzo'],
    ['consecutive months', [3, 4, 5], 'marzo-mayo'],
    ['separate ranges', [10, 9, 3, 4, 5], 'marzo-mayo y septiembre-octubre'],
    ['a range across the new year', [1, 2, 11, 12], 'noviembre-febrero'],
    [
      'the whole year',
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      'enero-diciembre'
    ],
    ['repeated and unknown months', [3, 3, 0, 13], 'marzo']
  ])('formats %s', (_case, months, expected) => {
    expect(formatMonthRanges(months)).toBe(expected);
  });
});
