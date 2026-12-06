import { describe, expect, it } from 'vitest';

import {
  CROP_GROWTH_STATUSES,
  isFinalGrowthStatus,
  isKnownGrowthStatus,
  isLivingGrowthStatus,
  toCropGrowthStatusView
} from '../../../src/shared/utils/cropGrowthStatus';

describe('cropGrowthStatus', () => {
  it.each(CROP_GROWTH_STATUSES)('keeps the contract status %s', (status) => {
    expect(toCropGrowthStatusView(status)).toBe(status);
  });

  it.each(['withered', '', 'HARVESTED'])(
    'turns the unexpected value "%s" into unknown',
    (value) => {
      expect(toCropGrowthStatusView(value)).toBe('unknown');
    }
  );

  it.each([
    ['seeded', true, false, true],
    ['planted', true, false, true],
    ['growing', true, false, true],
    ['harvested', false, true, true],
    ['dead', false, true, true],
    ['unknown', false, false, false]
  ] as const)(
    'classifies %s as living=%s, final=%s, known=%s',
    (status, living, final, known) => {
      expect(isLivingGrowthStatus(status)).toBe(living);
      expect(isFinalGrowthStatus(status)).toBe(final);
      expect(isKnownGrowthStatus(status)).toBe(known);
    }
  );
});
