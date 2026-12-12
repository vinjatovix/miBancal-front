import { describe, expect, it } from 'vitest';

import {
  occupiesBedSpace,
  spaceOccupyingCrops
} from '../../../src/shared/utils/cropSpaceOccupancy';
import type { CropGrowthStatus } from '../../../src/types/PlantInstance/PlantInstance';

const STATUSES: readonly CropGrowthStatus[] = [
  'seeded',
  'planted',
  'growing',
  'harvested',
  'dead'
];

describe('cropSpaceOccupancy', () => {
  it.each(STATUSES)('treats a %s crop as occupying space', (growthStatus) => {
    expect(occupiesBedSpace({ growthStatus })).toBe(true);
  });

  it('treats a crop with an unknown status as occupying space', () => {
    expect(occupiesBedSpace({ growthStatus: 'unknown' })).toBe(true);
  });

  it('keeps every crop in its original order', () => {
    const crops = STATUSES.map((growthStatus, index) => ({
      id: `crop-${index}`,
      growthStatus
    }));

    expect(spaceOccupyingCrops(crops)).toEqual(crops);
  });
});
