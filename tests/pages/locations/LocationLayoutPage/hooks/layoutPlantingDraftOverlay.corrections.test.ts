import { describe, expect, it } from 'vitest';

import {
  correctionDatesOf,
  type CorrectedValues
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import {
  buildEffectiveCropsByBed,
  buildEffectiveUnplacedByBed,
  indexServerCrops,
  type PlantingDraftOverlay
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftOverlay';
import { omitKeys } from '../../../../fixtures/omitKeys';
import {
  buildCropCorrection,
  CORRECTED_SOWING_DAY,
  SAVED_SOWING_DAY
} from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_ID = 'bed-1';
const placed = buildCropPlacementItem({
  id: 'placed',
  bedId: BED_ID,
  enteredAt: SAVED_SOWING_DAY
});
const unplaced = omitKeys(
  buildCropPlacementItem({
    id: 'unplaced',
    bedId: BED_ID,
    enteredAt: SAVED_SOWING_DAY
  }),
  ['position']
);
const CROPS = new Map([[BED_ID, [placed]]]);
const UNPLACED = new Map([[BED_ID, [unplaced]]]);
const SERVER = indexServerCrops(CROPS, UNPLACED);

function overlayOf(
  overrides: Partial<PlantingDraftOverlay> = {}
): PlantingDraftOverlay {
  return {
    created: [],
    moved: new Map(),
    removals: new Map(),
    statusChanges: new Map(),
    corrections: new Map([
      [placed.id, buildCropCorrection()],
      [unplaced.id, buildCropCorrection()]
    ]),
    ...overrides
  };
}

const CORRECTED = {
  sownAt: CORRECTED_SOWING_DAY,
  enteredAt: CORRECTED_SOWING_DAY
};

describe('corrected crops on the plan', () => {
  it('shows the corrected sowing day as the entry day of a placed crop', () => {
    const crops = buildEffectiveCropsByBed(CROPS, SERVER, overlayOf());

    expect(crops.get(BED_ID)).toEqual([{ ...placed, ...CORRECTED }]);
  });

  it('keeps the arrival as the entry day of a received crop', () => {
    const arrivedAt = '2026-12-26';
    const received = buildCropDetails({ arrival: { arrivedAt } });

    const crops = buildEffectiveCropsByBed(
      CROPS,
      SERVER,
      overlayOf({
        corrections: new Map([
          [
            placed.id,
            buildCropCorrection({ dates: correctionDatesOf(received) })
          ]
        ])
      })
    );

    expect(crops.get(BED_ID)?.[0]).toMatchObject({
      sownAt: CORRECTED_SOWING_DAY,
      enteredAt: arrivedAt
    });
  });

  it('shows the corrected seed lot and variety and removes an erased lot', () => {
    const withLot = { ...placed, seedLotId: 'lot-1' };
    const cropsWith = (changes: CorrectedValues) =>
      buildEffectiveCropsByBed(
        new Map([[BED_ID, [withLot]]]),
        SERVER,
        overlayOf({
          corrections: new Map([[placed.id, buildCropCorrection({ changes })]])
        })
      ).get(BED_ID)?.[0];

    expect(cropsWith({ seedLotId: 'lot-2' })?.seedLotId).toBe('lot-2');
    expect(cropsWith({ seedLotId: null })?.seedLotId).toBeUndefined();
    expect(cropsWith({ variety: 'Raf' })).toMatchObject({
      seedLotId: 'lot-1',
      variety: 'Raf'
    });
  });

  it('corrects a crop without a place', () => {
    const crops = buildEffectiveUnplacedByBed(UNPLACED, overlayOf());

    expect(crops.get(BED_ID)).toEqual([{ ...unplaced, ...CORRECTED }]);
  });

  it('corrects a crop without a place that gets one in the draft', () => {
    const position = { x: 5, y: 6 };
    const crops = buildEffectiveCropsByBed(
      new Map(),
      SERVER,
      overlayOf({ moved: new Map([[unplaced.id, position]]) }),
      UNPLACED
    );

    expect(crops.get(BED_ID)).toEqual([
      {
        ...unplaced,
        ...CORRECTED,
        position,
        hasMoved: true,
        isJustPlaced: true
      }
    ]);
  });

  it.each([
    [
      'last transplant',
      { lastTransplantAt: '2026-12-20', plantedAt: '2026-12-10' },
      '2026-12-20'
    ],
    [
      'planting day',
      { lastTransplantAt: null, plantedAt: '2026-12-10' },
      '2026-12-10'
    ]
  ])('keeps the %s as the entry day', (_, dates, enteredAt) => {
    const crops = buildEffectiveCropsByBed(
      CROPS,
      SERVER,
      overlayOf({
        corrections: new Map([
          [
            placed.id,
            buildCropCorrection({
              dates: { arrivedAt: null, sownAt: SAVED_SOWING_DAY, ...dates }
            })
          ]
        ])
      })
    );

    expect(crops.get(BED_ID)?.[0]).toMatchObject({
      sownAt: CORRECTED_SOWING_DAY,
      enteredAt
    });
  });
});
