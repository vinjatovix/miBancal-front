import { describe, expect, it } from 'vitest';

import { buildNewCrops } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCrops';
import type { LayoutCreateInput } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildLayoutCreateInput } from '../../../../fixtures/plantInstances/buildPlantInstance';

const GROUND = 'ground';
const SEEDBED = 'seedbed';
const BEDS = new Map([
  [GROUND, { bedType: 'in_ground' }],
  [SEEDBED, { bedType: 'seedbed' }]
] as const);

function newCrop(input: Partial<LayoutCreateInput>) {
  return buildNewCrops([buildLayoutCreateInput(input)], BEDS)[0];
}

describe('buildNewCrops', () => {
  it.each([
    [GROUND, 'with', { sownHere: true }, 'seeded'],
    [GROUND, 'without', {}, 'planted'],
    [SEEDBED, 'with', { sownHere: true }, 'seeded'],
    [SEEDBED, 'without', {}, 'seeded']
  ] as const)(
    'starts a crop of the %s bed %s a confirmed sowing',
    (bedId, _, origin, growthStatus) => {
      const crop = newCrop({ bedId, ...origin });

      expect(crop.growthStatus).toBe(growthStatus);
      expect(crop.sownHere).toBe('sownHere' in origin ? true : undefined);
    }
  );

  it('keeps the data of a bought seedling', () => {
    const boughtSeedling = {
      plantedAt: '2026-12-04',
      sownAtEstimated: true
    } as const;

    expect(newCrop({ bedId: GROUND, boughtSeedling })).toMatchObject({
      boughtSeedling,
      growthStatus: 'planted'
    });
  });
});
