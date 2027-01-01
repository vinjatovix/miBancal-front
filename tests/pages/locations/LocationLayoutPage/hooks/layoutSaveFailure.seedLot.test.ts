import { beforeEach, describe, expect, it, vi } from 'vitest';

import { runLayoutDraftSave } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutDraftSave';
import type { CorrectedValues } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { buildSavePayload } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftPayload';
import { LAYOUT_RELOADS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutReload';
import { LAYOUT_SAVE_RESULTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import {
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import type { CropRemoval } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropCorrection } from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const BED_ID = 'bed-1';
const HARVESTED: CropRemoval = { reason: 'harvested', endedAt: '2026-12-20' };

function saveRejected(
  rejectedKeys: readonly string[],
  corrections: readonly CorrectedValues[],
  removal?: CropRemoval
) {
  vi.mocked(batchUpdatePlantInstances).mockRejectedValue(
    new ApiError(
      'Validation failed',
      400,
      Object.fromEntries(rejectedKeys.map((key) => [key, 'is not available']))
    )
  );
  const ids = corrections.map((_, index) => `crop-${index}`);
  return runLayoutDraftSave(
    buildSavePayload(
      [],
      new Map(),
      new Map(removal ? ids.map((id) => [id, removal]) : []),
      new Map(),
      new Map(
        ids.map((id, index) => [
          id,
          buildCropCorrection({ changes: corrections[index] })
        ])
      ),
      new Map(
        ids.map((id) => [id, buildCropPlacementItem({ id, bedId: BED_ID })])
      )
    ),
    {
      effectiveCropsByBed: new Map(),
      isAnyLeftOut: false,
      storeUpdatedCrops: vi.fn(),
      storeConfirmed: vi.fn(),
      reloadBeds: async () => LAYOUT_RELOADS.refreshed,
      onConfirmed: vi.fn(),
      onSaved: vi.fn(),
      onCreationsSent: vi.fn(),
      onFailed: () => ({
        isSettled: false,
        isAnyOverruled: false,
        isPartlySaved: false,
        remainingCount: 1
      }),
      findCropName: () => 'Tomate'
    }
  );
}

describe('save with a rejected seed lot in a correction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['a crop that stays', undefined],
    ['a retired crop', HARVESTED]
  ])('finds the chosen lot of %s', async (_, removal) => {
    const result = await saveRejected(
      ['items.1.seedLotId'],
      [{ seedLotId: 'lot-1' }, { seedLotId: 'lot-2' }],
      removal
    );

    expect(result).toEqual({
      kind: LAYOUT_SAVE_RESULTS.seedLotRejected,
      rejectedLotIds: ['lot-2']
    });
    expect(batchRemovePlantInstances).not.toHaveBeenCalled();
  });

  it('is a general failure when no lot was sent for the crop', async () => {
    const result = await saveRejected(
      ['items.0.seedLotId'],
      [{ seedLotId: null }]
    );

    expect(result).toEqual({ kind: LAYOUT_SAVE_RESULTS.error });
  });
});
