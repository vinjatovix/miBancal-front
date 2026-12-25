import { describe, expect, it } from 'vitest';

import {
  findSowingLimitBreach,
  SOWING_LIMITS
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
  it.each([
    [SOWING_LIMITS.transplant, { firstTransplantAt: LIMIT_DAY }],
    [SOWING_LIMITS.planted, { plantedAt: LIMIT_DAY }],
    [SOWING_LIMITS.germinated, { germinatedAt: LIMIT_DAY }]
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
      plantedAt: '2026-12-05',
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
    const second = crop('second', { plantedAt: '2026-11-15' });

    expect(findSowingLimitBreach([free, first, second], DAY_AFTER)?.crop).toBe(
      first
    );
  });

  it('accepts any day, also a future one, without limits', () => {
    expect(findSowingLimitBreach([crop('free')], '2027-06-01')).toBeNull();
  });
});
