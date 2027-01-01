import { describe, expect, it } from 'vitest';

import {
  CROP_ORIGINS,
  cropOriginOf,
  effectiveOrigin,
  initialStatusFor,
  nurseryOf,
  originValuesOf,
  proposedOrigin
} from '../../../src/shared/utils/cropOrigin';

const YESTERDAY = '2026-12-03';
const TODAY = '2026-12-04';
const TOMORROW = '2026-12-05';
const SEEDLING = { plantedAt: YESTERDAY };
const { seed, boughtSeedling, other } = CROP_ORIGINS;

describe('cropOriginOf', () => {
  it.each([
    ['a confirmed sowing', { sownHere: true }, seed],
    ['a bought seedling', { boughtSeedling: SEEDLING }, boughtSeedling],
    [
      'a seedling without confirmation',
      { sownHere: false, boughtSeedling: SEEDLING },
      boughtSeedling
    ],
    ['no data', {}, other],
    ['empty data', { sownHere: false, boughtSeedling: null }, other]
  ])('reads the origin of a crop with %s', (_, crop, origin) => {
    expect(cropOriginOf(crop)).toBe(origin);
  });
});

describe('proposedOrigin', () => {
  it('proposes a seed only in a seedbed', () => {
    expect(proposedOrigin('seedbed')).toBe(seed);
    expect(proposedOrigin('raised_bed')).toBe(other);
    expect(proposedOrigin()).toBe(other);
  });
});

describe('effectiveOrigin', () => {
  it.each([
    [seed, TOMORROW, other],
    [seed, TODAY, seed],
    [seed, YESTERDAY, seed],
    [boughtSeedling, TOMORROW, boughtSeedling],
    [other, TOMORROW, other]
  ])('takes %s sown on %s as %s', (origin, sownAt, expected) => {
    expect(effectiveOrigin(origin, sownAt, TODAY)).toBe(expected);
  });
});

describe('initialStatusFor', () => {
  it.each([
    ['in_ground', true, 'seeded'],
    ['in_ground', false, 'planted'],
    ['seedbed', true, 'seeded'],
    ['seedbed', false, 'seeded'],
    [undefined, true, 'seeded'],
    [undefined, false, 'planted']
  ] as const)(
    'starts a crop of a %s bed with confirmed sowing %s as %s',
    (bedType, sownHere, status) => {
      expect(initialStatusFor(bedType, { sownHere })).toBe(status);
    }
  );
});

describe('nurseryOf', () => {
  it.each([
    ['  Vivero Sol ', 'Vivero Sol'],
    ['   ', undefined],
    ['', undefined]
  ])('takes the name "%s" as %s', (written, nursery) => {
    expect(nurseryOf(written)).toBe(nursery);
  });
});

describe('originValuesOf', () => {
  it('gives only the data of the chosen origin', () => {
    expect(originValuesOf(seed, SEEDLING)).toEqual({ sownHere: true });
    expect(originValuesOf(boughtSeedling, SEEDLING)).toEqual({
      boughtSeedling: SEEDLING
    });
    expect(originValuesOf(other, SEEDLING)).toEqual({});
  });

  it('gives nothing for a seedling without its data', () => {
    expect(originValuesOf(boughtSeedling, null)).toEqual({});
  });
});
