import { describe, expect, it } from 'vitest';

import {
  plannedDayOf,
  plannedHoleDayOf
} from '../../../src/shared/utils/plannedCrop';
import type { CropGrowthStatusView } from '../../../src/types/PlantInstance/plantPlacementTypes';

type PlannableCrop = Parameters<typeof plannedDayOf>[0];

const TODAY = '2027-01-15';
const YESTERDAY = '2027-01-14';
const IN_MARCH = '2027-03-03';
const IN_APRIL = '2027-04-10';

function buildCrop(overrides: Partial<PlannableCrop> = {}): PlannableCrop {
  return { growthStatus: 'planted', enteredAt: IN_MARCH, ...overrides };
}

describe('plannedDayOf', () => {
  it('returns the day a crop enters its bed when it is still to come', () => {
    expect(plannedDayOf(buildCrop(), TODAY)).toBe(IN_MARCH);
  });

  it.each([TODAY, YESTERDAY])(
    'returns nothing for a crop that entered on %s',
    (enteredAt) => {
      expect(plannedDayOf(buildCrop({ enteredAt }), TODAY)).toBeNull();
    }
  );

  it('uses the sowing day of a crop that is not saved yet', () => {
    const crop = buildCrop({ enteredAt: undefined, sownAt: IN_APRIL });

    expect(plannedDayOf(crop, TODAY)).toBe(IN_APRIL);
  });

  it('uses the planting day of a bought seedling that is not saved yet', () => {
    const crop = buildCrop({
      enteredAt: undefined,
      sownAt: YESTERDAY,
      boughtSeedling: { plantedAt: IN_MARCH }
    });

    expect(plannedDayOf(crop, TODAY)).toBe(IN_MARCH);
  });

  it('returns nothing for a crop without a known day', () => {
    expect(plannedDayOf(buildCrop({ enteredAt: undefined }), TODAY)).toBeNull();
  });

  it.each<CropGrowthStatusView>(['harvested', 'dead', 'unknown'])(
    'returns nothing for a %s crop',
    (growthStatus) => {
      expect(plannedDayOf(buildCrop({ growthStatus }), TODAY)).toBeNull();
    }
  );
});

describe('plannedHoleDayOf', () => {
  it('returns the closest day when every seed is planned', () => {
    const seeds = [buildCrop({ enteredAt: IN_APRIL }), buildCrop()];

    expect(plannedHoleDayOf(seeds, TODAY)).toBe(IN_MARCH);
  });

  it('returns nothing when one of the seeds is already sown', () => {
    const seeds = [buildCrop(), buildCrop({ enteredAt: TODAY })];

    expect(plannedHoleDayOf(seeds, TODAY)).toBeNull();
  });
});
