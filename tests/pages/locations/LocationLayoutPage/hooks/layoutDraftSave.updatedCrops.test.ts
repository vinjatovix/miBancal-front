import { beforeEach, describe, expect, it, vi } from 'vitest';

import { runLayoutDraftSave } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutDraftSave';
import { LAYOUT_SAVE_RESULTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import { batchUpdatePlantInstances } from '../../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { buildPlantInstance } from '../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const SAVED = buildPlantInstance({ id: 'a', bedId: 'bed-1', version: 2 });

describe('runLayoutDraftSave with updated crops', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('stores the crops of the saved bed before reloading when another bed fails', async () => {
    vi.mocked(batchUpdatePlantInstances)
      .mockResolvedValueOnce({ data: [SAVED] })
      .mockRejectedValueOnce(new ApiError('Unavailable', 503));
    const steps: unknown[] = [];

    const result = await runLayoutDraftSave(
      {
        affectedBedIds: new Set(['bed-1', 'bed-2']),
        creationsByBed: new Map(),
        retiredCorrectionsByBed: new Map(),
        updatesByBed: new Map([
          ['bed-1', [{ id: 'a', version: 1, notes: 'Podada' }]],
          ['bed-2', [{ id: 'b', version: 1, notes: 'Podada' }]]
        ]),
        removalsByBed: new Map()
      },
      {
        effectiveCropsByBed: new Map(),
        storeUpdatedCrops: (crops) => steps.push(crops),
        invalidateBeds: async () => {
          steps.push('reload');
        },
        onSaved: vi.fn(),
        onFailed: vi.fn(),
        findCropName: () => undefined
      }
    );

    expect(result.kind).toBe(LAYOUT_SAVE_RESULTS.error);
    expect(steps).toEqual([[SAVED], 'reload']);
  });
});
