import { describe, expect, it } from 'vitest';

import { fitsTarget } from '../../../../src/pages/cultivationLog/utils/anomalyTargetFit';

describe('fitsTarget', () => {
  it.each([
    ['pest', 'pest', true],
    ['pest', 'fungus', false],
    ['pest', 'disease', false],
    ['disease', 'pest', false],
    ['disease', 'fungus', true],
    ['disease', 'disease', true],
    ['disorder', 'pest', true],
    ['disorder', 'fungus', true],
    ['disorder', 'disease', true]
  ] as const)('a %s fits a %s target: %s', (category, target, fits) => {
    expect(fitsTarget(category, target)).toBe(fits);
  });

  it.each(['pest', 'fungus', 'disease'] as const)(
    'an unknown category never fits a %s target',
    (target) => {
      expect(fitsTarget('weed', target)).toBe(false);
      expect(fitsTarget(undefined, target)).toBe(false);
    }
  );
});
