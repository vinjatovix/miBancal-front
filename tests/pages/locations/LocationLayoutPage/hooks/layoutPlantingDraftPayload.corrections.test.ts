import { describe, expect, it } from 'vitest';

import { buildSavePayload } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftPayload';
import type { CropRemoval } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import {
  buildCropCorrection,
  CORRECTED_SOWING_DAY
} from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_ID = 'bed-1';
const SERVER = new Map([
  [
    'crop-1',
    buildCropPlacementItem({ id: 'crop-1', bedId: BED_ID, version: 4 })
  ]
]);
const HARVESTED: CropRemoval = { reason: 'harvested', endedAt: '2026-12-20' };

function payloadWith({
  version = 4,
  isMoved = false,
  isRetired = false
}: {
  readonly version?: number;
  readonly isMoved?: boolean;
  readonly isRetired?: boolean;
}) {
  return buildSavePayload(
    [],
    new Map(isMoved ? [['crop-1', { x: 7, y: 8 }]] : []),
    new Map(isRetired ? [['crop-1', HARVESTED]] : []),
    new Map(),
    new Map([['crop-1', buildCropCorrection({ version })]]),
    SERVER
  );
}

describe('buildSavePayload with corrections', () => {
  it('sends a crop that is only corrected', () => {
    const { updatesByBed, retiredCorrectionsByBed, affectedBedIds } =
      payloadWith({});

    expect(updatesByBed.get(BED_ID)).toEqual([
      { id: 'crop-1', version: 4, sownAt: CORRECTED_SOWING_DAY }
    ]);
    expect(retiredCorrectionsByBed.size).toBe(0);
    expect(affectedBedIds).toEqual(new Set([BED_ID]));
  });

  it('joins the correction and the move of a crop in one item', () => {
    expect(payloadWith({ isMoved: true }).updatesByBed.get(BED_ID)).toEqual([
      {
        id: 'crop-1',
        version: 4,
        sownAt: CORRECTED_SOWING_DAY,
        position: { x: 7, y: 8 }
      }
    ]);
  });

  it('separates the correction of a crop that will be retired', () => {
    const payload = payloadWith({ isMoved: true, isRetired: true });

    expect(payload.retiredCorrectionsByBed.get(BED_ID)).toEqual([
      { id: 'crop-1', version: 4, sownAt: CORRECTED_SOWING_DAY }
    ]);
    expect(payload.updatesByBed.size).toBe(0);
    expect(payload.removalsByBed.get(BED_ID)).toHaveLength(1);
  });

  it.each([
    [2, 2],
    [6, 4]
  ])(
    'with data of version %i and a plan of version 4 sends version %i',
    (version, sent) => {
      expect(
        payloadWith({ version }).updatesByBed.get(BED_ID)?.[0].version
      ).toBe(sent);
      expect(
        payloadWith({
          version,
          isRetired: true
        }).retiredCorrectionsByBed.get(BED_ID)?.[0].version
      ).toBe(sent);
    }
  );
});
