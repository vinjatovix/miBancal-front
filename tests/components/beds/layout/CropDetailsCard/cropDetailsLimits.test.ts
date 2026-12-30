import { describe, expect, it } from 'vitest';

import {
  findPlantingLimitBreach,
  findSowingLimitBreach,
  PLANTING_LIMITS,
  SOWING_LIMITS,
  type SowingLimit
} from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsLimits';
import type { CropDetails } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';

const DAY_BEFORE = '2026-11-30';
const LIMIT_DAY = '2026-12-01';
const DAY_AFTER = '2026-12-02';

function crop(id: string, details: Partial<CropDetails> = {}) {
  return { id, details: buildCropDetails(details) };
}

describe('findSowingLimitBreach', () => {
  it.each<[SowingLimit, Partial<CropDetails>]>([
    [SOWING_LIMITS.transplant, { firstTransplantAt: LIMIT_DAY }],
    [SOWING_LIMITS.planted, { boughtSeedling: { plantedAt: LIMIT_DAY } }],
    [SOWING_LIMITS.germinated, { germinatedAt: LIMIT_DAY }],
    [SOWING_LIMITS.arrival, { arrival: { arrivedAt: LIMIT_DAY } }]
  ])('rejects a sowing day after the %s day only', (limit, details) => {
    const limited = crop('limited', details);

    expect(findSowingLimitBreach([limited], DAY_BEFORE)).toBeNull();
    expect(findSowingLimitBreach([limited], LIMIT_DAY)).toBeNull();
    expect(findSowingLimitBreach([limited], DAY_AFTER)).toEqual({
      crop: limited,
      limit,
      day: LIMIT_DAY
    });
  });

  it('compares with the first transplant, not with the last one', () => {
    const moved = crop('moved', {
      firstTransplantAt: LIMIT_DAY,
      lastTransplantAt: '2026-12-20'
    });

    expect(findSowingLimitBreach([moved], DAY_AFTER)).toMatchObject({
      limit: SOWING_LIMITS.transplant,
      day: LIMIT_DAY
    });
  });

  it('reports the earliest of the limits that the day breaks', () => {
    const limited = crop('limited', {
      firstTransplantAt: '2026-12-10',
      boughtSeedling: { plantedAt: '2026-12-05' },
      germinatedAt: '2026-12-08'
    });

    expect(findSowingLimitBreach([limited], '2026-12-20')).toMatchObject({
      limit: SOWING_LIMITS.planted,
      day: '2026-12-05'
    });
  });

  it('reports the first crop that blocks the day', () => {
    const free = crop('free');
    const first = crop('first', { germinatedAt: LIMIT_DAY });
    const second = crop('second', {
      boughtSeedling: { plantedAt: '2026-11-15' }
    });

    expect(findSowingLimitBreach([free, first, second], DAY_AFTER)?.crop).toBe(
      first
    );
  });

  it('accepts any day, also a future one, without limits', () => {
    expect(findSowingLimitBreach([crop('free')], '2027-06-01')).toBeNull();
  });
});

describe('findSowingLimitBreach with a seedling whose day is still empty', () => {
  it('does not compare the sowing day with the empty one', () => {
    const marked = crop('marked', { boughtSeedling: { plantedAt: '' } });

    expect(findSowingLimitBreach([marked], DAY_AFTER)).toBeNull();
  });
});

describe('findPlantingLimitBreach', () => {
  function seedling(
    plantedAt: string,
    details: Partial<CropDetails> = {},
    isSowingDayCorrected = false
  ) {
    return {
      ...crop('seedling', { boughtSeedling: { plantedAt }, ...details }),
      isSowingDayCorrected
    };
  }

  it('rejects a planting day after the first transplant only', () => {
    const moved = {
      firstTransplantAt: LIMIT_DAY,
      lastTransplantAt: '2026-12-20'
    };
    const late = seedling(DAY_AFTER, moved);

    expect(findPlantingLimitBreach([seedling(DAY_BEFORE, moved)])).toBeNull();
    expect(findPlantingLimitBreach([seedling(LIMIT_DAY, moved)])).toBeNull();
    expect(findPlantingLimitBreach([late])).toEqual({
      crop: late,
      limit: PLANTING_LIMITS.transplant,
      day: LIMIT_DAY
    });
  });

  it('rejects a planting day before the sowing only', () => {
    const sown = { sownAt: LIMIT_DAY };
    const early = seedling(DAY_BEFORE, sown);

    expect(findPlantingLimitBreach([seedling(DAY_AFTER, sown)])).toBeNull();
    expect(findPlantingLimitBreach([seedling(LIMIT_DAY, sown)])).toBeNull();
    expect(findPlantingLimitBreach([early])).toEqual({
      crop: early,
      limit: PLANTING_LIMITS.sown,
      day: LIMIT_DAY
    });
  });

  it('leaves the order of the days to the sowing day when both change', () => {
    const early = seedling(DAY_BEFORE, { sownAt: LIMIT_DAY }, true);

    expect(findPlantingLimitBreach([early])).toBeNull();
    expect(findSowingLimitBreach([early], LIMIT_DAY)).toMatchObject({
      limit: SOWING_LIMITS.planted,
      day: DAY_BEFORE
    });
  });

  it('reports the first crop that breaks a limit and skips the sown ones', () => {
    const sown = { ...crop('sown'), isSowingDayCorrected: false };
    const good = seedling(LIMIT_DAY);
    const early = seedling('2026-11-01');

    expect(findPlantingLimitBreach([sown, good, early])?.crop).toBe(early);
    expect(findPlantingLimitBreach([sown, good])).toBeNull();
  });
});
