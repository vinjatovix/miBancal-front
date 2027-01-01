import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PLANTING_TOOLS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import '../../../../../src/i18n/messages/beds';
import { t } from '../../../../../src/i18n/core/t';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { isPlanLocked } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/planSaving';
import { useLayoutPlantPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantPlacement';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances
} from '../../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import { ToastProvider } from '../../../../../src/shared/toast/ToastContext';
import { toastStore } from '../../../../../src/shared/toast/toastStore';
import { todayCalendarDate } from '../../../../../src/shared/utils/todayCalendarDate';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildSpatialConflictError } from '../../../../fixtures/plantInstances/buildSpatialConflictError';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/shared/auth/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } })
}));

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

vi.mock('../../../../../src/services/plants.service', async () => {
  const mocks = await import('../../../../test-utils/layoutServiceMocks');
  return mocks.buildPlantsServiceMock();
});

vi.mock('../../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn(() => Promise.resolve([]))
}));

const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);
const mockedBatchRemove = vi.mocked(batchRemovePlantInstances);

const bed: ResolvedBed = {
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

const existing = buildCropPlacementItem({
  id: 'crop-a1',
  bedId: 'bed-a',
  position: { x: 50, y: 50 },
  vitalRadius: 10,
  enteredAt: '2020-01-01'
});

function renderPlacement() {
  const cropsByBed = new Map<string, readonly CropPlacementItem[]>([
    ['bed-a', [existing]]
  ]);
  const queryClient = createTestQueryClient();
  return renderHook(
    () =>
      useLayoutPlantPlacement({
        locationId: 'loc-1',
        beds: [bed],
        cropsByBed,
        activeBedId: 'bed-a'
      }),
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          <ToastProvider>{children}</ToastProvider>
        </QueryClientProvider>
      )
    }
  );
}

type Placement = ReturnType<typeof renderPlacement>['result'];

function placeNewCrop(result: Placement): CropPlacementItem {
  act(() => result.current.selectPalettePlant(buildPlantListItem()));
  act(() => result.current.brush.handlePointerDown({ x: 15, y: 15 }));
  act(() => result.current.brush.handlePointerUp());
  const created = result.current.effectiveCropsByBed
    .get('bed-a')
    ?.find((crop) => crop.isNew);
  if (!created) throw new Error('Expected a new crop in the draft');
  return created;
}

function conflict(errors: Record<string, string> | undefined, message: string) {
  const payload = buildSpatialConflictError(errors, message);
  return new ApiError(payload.message, 409, payload.errors);
}

async function save(result: Placement) {
  await act(async () => {
    await result.current.save();
  });
}

function marks(result: Placement) {
  return (result.current.markedCropsByBed.get('bed-a') ?? [])
    .filter((crop) => crop.saveConflict)
    .map((crop) => [crop.id, crop.saveConflict]);
}

function lastToastMessage(): string | undefined {
  return toastStore.getSnapshot().at(-1)?.message;
}

const existingConflict = {
  conflictType: 'existing',
  itemIndex: '0',
  collidingWithCropId: 'crop-a1',
  distance: '7.50cm',
  minRequired: '15.00cm'
};

beforeEach(() => {
  vi.clearAllMocks();
  toastStore.clearToasts();
});

describe('useLayoutPlantPlacement save conflicts', () => {
  it.each(['Spatial conflict', 'Crop 3 too close'])(
    'marks both crops and explains an existing conflict with message %j',
    async (message) => {
      mockedBatchPlace.mockRejectedValueOnce(
        conflict(existingConflict, message)
      );
      const { result } = renderPlacement();
      const created = placeNewCrop(result);

      await save(result);

      expect(marks(result)).toEqual([
        ['crop-a1', 'colliding'],
        [created.id, 'offending']
      ]);
      expect(lastToastMessage()).toBe(
        t('bed.placement.save_failure.existing_spacing_with_distance', {
          distance: '7,5',
          minRequired: '15'
        })
      );
      expect(result.current.pendingCount).toBe(1);
      expect(
        [...result.current.effectiveCropsByBed.values()]
          .flat()
          .some((crop) => crop.saveConflict)
      ).toBe(false);
    }
  );

  it('drops the marks when the offending crop is removed', async () => {
    mockedBatchPlace.mockRejectedValueOnce(
      conflict(existingConflict, 'Spatial conflict')
    );
    const { result } = renderPlacement();
    const created = placeNewCrop(result);
    await save(result);

    act(() => result.current.setToolMode(PLANTING_TOOLS.select));
    act(() => result.current.selectCrop(created.id));
    act(() => result.current.deleteSelectedCrops());

    expect(result.current.effectiveCropsByBed.get('bed-a')).toEqual([existing]);
    expect(marks(result)).toEqual([]);
  });

  it('lets the colliding crop be retired so the conflict no longer blocks saving', async () => {
    mockedBatchPlace.mockRejectedValueOnce(
      conflict(existingConflict, 'Spatial conflict')
    );
    const { result } = renderPlacement();
    const created = placeNewCrop(result);
    await save(result);

    act(() => result.current.setToolMode(PLANTING_TOOLS.select));
    act(() => result.current.selectCrop('crop-a1'));
    expect(result.current.retirement.canRetire).toBe(true);
    act(() => result.current.retirement.open());
    const endedAt = todayCalendarDate();
    act(() =>
      result.current.retirement.confirm({ reason: 'harvested', endedAt })
    );

    expect(marks(result)).not.toContainEqual(['crop-a1', 'colliding']);
    mockedBatchRemove.mockResolvedValueOnce(undefined);
    mockedBatchPlace.mockResolvedValueOnce({ data: [] });
    await save(result);
    expect(mockedBatchRemove).toHaveBeenCalledWith({
      items: [
        {
          id: 'crop-a1',
          version: existing.version,
          reason: 'harvested',
          endedAt
        }
      ]
    });
    expect(mockedBatchPlace).toHaveBeenLastCalledWith(
      expect.objectContaining({
        items: [expect.objectContaining({ id: created.id })]
      })
    );
    expect(result.current.pendingCount).toBe(0);
  });

  it('drops the marks when the changes are discarded', async () => {
    mockedBatchPlace.mockRejectedValueOnce(
      conflict(existingConflict, 'Spatial conflict')
    );
    const { result } = renderPlacement();
    placeNewCrop(result);
    await save(result);

    act(() => result.current.discardChanges());

    expect(marks(result)).toEqual([]);
  });

  it('explains a conflict without conflictType and marks nothing', async () => {
    mockedBatchPlace.mockRejectedValueOnce(
      conflict(undefined, 'Spatial conflict')
    );
    const { result } = renderPlacement();
    placeNewCrop(result);

    await save(result);

    expect(marks(result)).toEqual([]);
    expect(lastToastMessage()).toBe(
      t('bed.placement.save_failure.general_conflict')
    );
    expect(result.current.pendingCount).toBe(1);
  });

  it('keeps the removal pending after a precondition failure', async () => {
    mockedBatchRemove.mockRejectedValueOnce(new PreconditionFailedError());
    const { result } = renderPlacement();
    act(() => result.current.setToolMode(PLANTING_TOOLS.select));
    act(() => result.current.selectCrop('crop-a1'));
    act(() => result.current.deleteSelectedCrops());

    await save(result);

    expect(lastToastMessage()).toBe(
      t('bed.placement.save_failure.precondition_failed')
    );
    expect(result.current.hasChanges).toBe(true);
    expect(isPlanLocked(result.current.interaction.state)).toBe(false);
    expect(marks(result)).toEqual([]);
  });

  it('explains a concurrent modification and keeps the draft', async () => {
    mockedBatchPlace.mockRejectedValueOnce(
      conflict(
        { conflictType: 'concurrentModification', bedId: 'bed-a' },
        'Bed changed'
      )
    );
    const { result } = renderPlacement();
    placeNewCrop(result);

    await save(result);

    expect(lastToastMessage()).toBe(
      t('bed.placement.save_failure.concurrent_modification')
    );
    expect(result.current.pendingCount).toBe(1);
    expect(mockedBatchPlace).toHaveBeenCalledTimes(1);
  });
});
