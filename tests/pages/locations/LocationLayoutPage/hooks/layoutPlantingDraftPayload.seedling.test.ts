import { describe, expect, it } from 'vitest';

import type { CorrectedValues } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { buildSavePayload } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftPayload';
import type { NewCrop } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropCorrection } from '../../../../fixtures/plantInstances/buildCropCorrection';
import {
  buildCropPlacementItem,
  buildNewCrop
} from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_ID = 'bed-1';
const PLANTED = { plantedAt: '2026-12-04' };
const ESTIMATED = { ...PLANTED, sownAtEstimated: true } as const;
const FROM_SOL = { ...PLANTED, nursery: 'Vivero Sol' };

function createdItem(crop: Partial<NewCrop>) {
  const payload = buildSavePayload(
    [buildNewCrop({ bedId: BED_ID, ...crop })],
    new Map(),
    new Map(),
    new Map(),
    new Map(),
    new Map()
  );
  return payload.creationsByBed.get(BED_ID)?.[0];
}

function correctedItem(base: CorrectedValues, changes: CorrectedValues) {
  const payload = buildSavePayload(
    [],
    new Map(),
    new Map(),
    new Map(),
    new Map([['crop-1', buildCropCorrection({ base, changes })]]),
    new Map([
      ['crop-1', buildCropPlacementItem({ id: 'crop-1', bedId: BED_ID })]
    ])
  );
  return payload.updatesByBed.get(BED_ID)?.[0];
}

describe('buildSavePayload with bought seedlings', () => {
  it.each([PLANTED, ESTIMATED, FROM_SOL])(
    'creates a seedling without lot nor hole: %o',
    (boughtSeedling) => {
      const item = createdItem({
        boughtSeedling,
        seedLotId: 'lot-1',
        holeId: 'hole-1'
      });

      expect(item?.boughtSeedling).toStrictEqual(boughtSeedling);
      expect(item).not.toHaveProperty('seedLotId');
      expect(item).not.toHaveProperty('holeId');
    }
  );

  it('creates a sown crop with its lot and hole and without the mark', () => {
    const item = createdItem({ seedLotId: 'lot-1', holeId: 'hole-1' });

    expect(item).toMatchObject({ seedLotId: 'lot-1', holeId: 'hole-1' });
    expect(item).not.toHaveProperty('boughtSeedling');
    expect(item).not.toHaveProperty('sownHere');
  });

  it('creates a confirmed sowing with its lot and hole', () => {
    const confirmed = {
      sownHere: true,
      seedLotId: 'lot-1',
      holeId: 'hole-1'
    } as const;

    expect(createdItem(confirmed)).toMatchObject(confirmed);
  });

  it.each<[string, Partial<NewCrop>]>([
    ['whose sowing is not confirmed', { sownHere: false }],
    ['bought as a seedling', { sownHere: false, boughtSeedling: PLANTED }]
  ])('creates a crop %s without a confirmed sowing', (_, crop) => {
    expect(createdItem(crop)).not.toHaveProperty('sownHere');
  });

  it.each<[string, CorrectedValues, CorrectedValues, object]>([
    [
      'marks and removes the lot in the same item',
      { boughtSeedling: null, seedLotId: 'lot-1' },
      { boughtSeedling: PLANTED, seedLotId: null },
      { boughtSeedling: PLANTED, seedLotId: null }
    ],
    [
      'marks with an estimated sowing day',
      { boughtSeedling: null },
      { boughtSeedling: ESTIMATED },
      { boughtSeedling: ESTIMATED }
    ],
    [
      'removes the mark without the sowing day',
      { boughtSeedling: ESTIMATED },
      { boughtSeedling: null },
      { boughtSeedling: null }
    ],
    [
      'changes only the day',
      { boughtSeedling: ESTIMATED },
      { boughtSeedling: { plantedAt: '2026-12-10', sownAtEstimated: true } },
      { boughtSeedling: { plantedAt: '2026-12-10' } }
    ],
    [
      'sends true for a day that is now estimated',
      { boughtSeedling: PLANTED },
      { boughtSeedling: ESTIMATED },
      { boughtSeedling: { sownAtEstimated: true } }
    ],
    [
      'sends false for a day that is no longer estimated',
      { boughtSeedling: ESTIMATED },
      { boughtSeedling: PLANTED },
      { boughtSeedling: { sownAtEstimated: false } }
    ],
    [
      'changes only the day of a seedling with its nursery',
      { boughtSeedling: FROM_SOL },
      { boughtSeedling: { ...FROM_SOL, plantedAt: '2026-12-10' } },
      { boughtSeedling: { plantedAt: '2026-12-10' } }
    ],
    [
      'changes only the nursery',
      { boughtSeedling: FROM_SOL },
      { boughtSeedling: { ...PLANTED, nursery: 'Vivero Luna' } },
      { boughtSeedling: { nursery: 'Vivero Luna' } }
    ],
    [
      'sends null for a nursery that was erased',
      { boughtSeedling: FROM_SOL },
      { boughtSeedling: PLANTED },
      { boughtSeedling: { nursery: null } }
    ],
    [
      'marks a seedling with its nursery',
      { boughtSeedling: null },
      { boughtSeedling: FROM_SOL },
      { boughtSeedling: FROM_SOL }
    ],
    [
      'confirms the sowing of a former seedling',
      { sownHere: false, boughtSeedling: PLANTED },
      { sownHere: true, boughtSeedling: null },
      { sownHere: true, boughtSeedling: null }
    ],
    [
      'marks a confirmed sowing as a seedling without its confirmation',
      { sownHere: true, boughtSeedling: null },
      { sownHere: false, boughtSeedling: PLANTED },
      { boughtSeedling: PLANTED }
    ],
    [
      'takes back a confirmed sowing',
      { sownHere: true },
      { sownHere: false },
      { sownHere: false }
    ]
  ])('%s', (_, base, changes, sent) => {
    expect(correctedItem(base, changes)).toEqual({
      id: 'crop-1',
      version: 1,
      ...sent
    });
  });
});
