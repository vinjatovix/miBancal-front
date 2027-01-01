import {
  QueryClient,
  QueryClientProvider,
  useQuery
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLayoutPlantPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantPlacement';
import { SEEDBED_TYPE } from '../../../../../src/types/Bed/Bed';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { PLANTING_TOOLS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import type { Coordinates } from '../../../../../src/types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../../src/services/plantInstances.service';
import type { LocationLayoutWithMeta } from '../../../../../src/services/locations.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { bedKeys } from '../../../../../src/shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../../../src/shared/reactQuery/cultivationLogKeys';
import { layoutCatalogKeys } from '../../../../../src/shared/reactQuery/layoutCatalogKeys';
import { locationKeys } from '../../../../../src/shared/reactQuery/locationKeys';
import { plantInstanceKeys } from '../../../../../src/shared/reactQuery/plantInstanceKeys';
import { ToastProvider } from '../../../../../src/shared/toast/ToastContext';
import { buildLocationLayout } from '../../../../fixtures/locations/buildLocationLayout';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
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

const bed: ResolvedBed = {
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

const crop = buildCropPlacementItem({
  id: 'crop-a1',
  bedId: 'bed-a',
  position: { x: 50, y: 50 },
  vitalRadius: 10
});

const plant = buildPlantListItem({ id: 'plant-1' });

const PLAN: LocationLayoutWithMeta = {
  layout: buildLocationLayout(),
  etag: '"1"'
};

function renderPlantPlacement(crops: readonly CropPlacementItem[] = [crop]) {
  const cropsByBed = new Map<string, readonly CropPlacementItem[]>([
    ['bed-a', crops]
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

function sowAt(
  placement: () => ReturnType<typeof useLayoutPlantPlacement>,
  point: Coordinates
): void {
  act(() => placement().brush.handlePointerDown(point));
  act(() => placement().brush.handlePointerUp());
}

describe('useLayoutPlantPlacement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exposes placement defaults', () => {
    const { result } = renderPlantPlacement();
    expect(result.current.toolMode).toBe(PLANTING_TOOLS.brush);
    expect(result.current.activePlantId).toBeNull();
    expect(result.current.selectedCropId).toBeNull();
    expect(result.current.hasChanges).toBe(false);
    expect(result.current.effectiveCropsByBed.get('bed-a')).toHaveLength(1);
  });

  it('switches the tool mode', () => {
    const { result } = renderPlantPlacement();
    act(() => result.current.setToolMode(PLANTING_TOOLS.select));
    expect(result.current.toolMode).toBe(PLANTING_TOOLS.select);
    act(() => result.current.setToolMode(PLANTING_TOOLS.brush));
    expect(result.current.toolMode).toBe(PLANTING_TOOLS.brush);
  });

  it('selects a palette plant and sows it without choosing the brush', () => {
    const { result } = renderPlantPlacement();
    act(() => result.current.setToolMode(PLANTING_TOOLS.select));
    act(() => result.current.selectPalettePlant(plant));
    expect(result.current.activePlantId).toBe('plant-1');
    sowAt(() => result.current, { x: 20, y: 20 });
    expect(result.current.hasChanges).toBe(true);
    expect(result.current.pendingCount).toBeGreaterThan(0);
  });

  it('selects and clears crops', () => {
    const { result } = renderPlantPlacement();
    act(() => result.current.setToolMode(PLANTING_TOOLS.select));
    act(() => result.current.selectCrop('crop-a1'));
    expect(result.current.selectedCropId).toBe('crop-a1');
    expect(result.current.selectedCrop?.id).toBe('crop-a1');
    act(() => result.current.clearSelection());
    expect(result.current.selectedCropId).toBeNull();
  });

  it('drives the palette drag-and-drop wrappers', () => {
    const { result } = renderPlantPlacement();
    act(() => result.current.dragPalettePlant(plant));
    act(() => result.current.updateDropPreview({ x: 20, y: 20 }));
    expect(result.current.preview).toMatchObject({ bedId: 'bed-a' });
    act(() => result.current.clearPreview());
    expect(result.current.preview).toBeNull();
    act(() => result.current.dropPlant({ x: 20, y: 20 }, 'plant-1'));
    expect(result.current.hasChanges).toBe(true);
    act(() => result.current.cancelPalettePlant());
    expect(result.current.activePlantId).toBeNull();
  });

  it('resets all placement interaction state', () => {
    const { result } = renderPlantPlacement();
    act(() => result.current.selectPalettePlant(plant));
    act(() => result.current.reset());
    expect(result.current.activePlantId).toBeNull();
    expect(result.current.selectedCropId).toBeNull();
  });

  it('discards staged changes', () => {
    const { result } = renderPlantPlacement();
    act(() => result.current.selectPalettePlant(plant));
    sowAt(() => result.current, { x: 20, y: 20 });
    expect(result.current.hasChanges).toBe(true);
    act(() => result.current.discardChanges());
    expect(result.current.hasChanges).toBe(false);
  });

  it.each(['harvested', 'dead'] as const)(
    'frees the spot of a %s crop removed in the draft',
    (growthStatus) => {
      const terminal = { ...crop, growthStatus };
      const { result } = renderPlantPlacement([terminal]);
      act(() => result.current.selectPalettePlant(plant));

      sowAt(() => result.current, { x: 50, y: 50 });
      expect(result.current.hasChanges).toBe(false);

      act(() => result.current.setToolMode(PLANTING_TOOLS.select));
      act(() => result.current.selectCrop(terminal.id));
      act(() => result.current.deleteSelectedCrops());
      act(() => result.current.selectPalettePlant(plant));
      sowAt(() => result.current, { x: 50, y: 50 });

      const crops = result.current.effectiveCropsByBed.get('bed-a') ?? [];
      expect(crops.map((item) => item.id)).not.toContain(terminal.id);
      expect(crops.filter((item) => item.isNew)).toHaveLength(1);
    }
  );

  it('deletes only the placed crops of the selection, and undoes it', () => {
    const unplaced = omitKeys({ ...crop, id: 'crop-unplaced' }, ['position']);
    const queryClient = createTestQueryClient();
    const { result } = renderHook(
      () =>
        useLayoutPlantPlacement({
          locationId: 'loc-1',
          beds: [bed],
          cropsByBed: new Map([['bed-a', [crop]]]),
          unplacedByBed: new Map([['bed-a', [unplaced]]]),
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
    act(() => result.current.setToolMode(PLANTING_TOOLS.select));
    act(() => result.current.selectCropIds(new Set([crop.id, unplaced.id])));
    act(() => result.current.deleteSelectedCrops());

    expect(result.current.effectiveCropsByBed.get('bed-a')).toEqual([]);
    expect(result.current.effectiveUnplacedByBed.get('bed-a')).toHaveLength(1);
    expect(result.current.selectedCropCount).toBe(0);

    act(() => result.current.undo());

    expect(result.current.effectiveCropsByBed.get('bed-a')).toHaveLength(1);
    expect(result.current.canUndo).toBe(false);
  });

  describe('cache invalidation after saving', () => {
    const bedB: ResolvedBed = {
      ...bed,
      id: 'bed-b',
      position: { x: 200, y: 0 }
    };

    function seededClient(): QueryClient {
      const queryClient = new QueryClient();
      const keys = [
        plantInstanceKeys.byBeds('user-1', ['bed-a', 'bed-b', 'bed-c']),
        plantInstanceKeys.byBeds('user-1', ['bed-d']),
        plantInstanceKeys.byBeds('user-2', ['bed-a']),
        bedKeys.detail('user-1', 'bed-a'),
        bedKeys.detail('user-1', 'bed-b'),
        layoutCatalogKeys.plant('plant-1', 'public'),
        layoutCatalogKeys.relations('plant-1', 'public')
      ];
      for (const key of keys) queryClient.setQueryData(key, { data: [] });
      queryClient.setQueryData(locationKeys.layout('loc-1'), PLAN);
      return queryClient;
    }

    function isInvalidated(
      queryClient: QueryClient,
      queryKey: readonly unknown[]
    ): boolean | undefined {
      return queryClient.getQueryState(queryKey)?.isInvalidated;
    }

    it('invalidates the crops of the saved beds and nothing from the plant catalog', async () => {
      vi.mocked(batchPlacePlantInstances).mockResolvedValue({ data: [] });
      const queryClient = seededClient();
      const { result } = renderHook(
        () =>
          useLayoutPlantPlacement({
            locationId: 'loc-1',
            beds: [bed, bedB],
            cropsByBed: new Map([
              ['bed-a', []],
              ['bed-b', []]
            ]),
            activeBedId: null
          }),
        {
          wrapper: ({ children }) => (
            <QueryClientProvider client={queryClient}>
              <ToastProvider>{children}</ToastProvider>
            </QueryClientProvider>
          )
        }
      );
      act(() => result.current.selectPalettePlant(plant));
      sowAt(() => result.current, { x: 20, y: 20 });
      sowAt(() => result.current, { x: 220, y: 20 });

      await act(async () => {
        await result.current.save();
      });

      expect(vi.mocked(batchPlacePlantInstances)).toHaveBeenCalledTimes(2);
      expect(
        isInvalidated(
          queryClient,
          plantInstanceKeys.byBeds('user-1', ['bed-a', 'bed-b', 'bed-c'])
        )
      ).toBe(true);
      expect(
        isInvalidated(
          queryClient,
          plantInstanceKeys.byBeds('user-1', ['bed-d'])
        )
      ).toBe(false);
      expect(
        isInvalidated(
          queryClient,
          plantInstanceKeys.byBeds('user-2', ['bed-a'])
        )
      ).toBe(false);
      expect(
        isInvalidated(queryClient, bedKeys.detail('user-1', 'bed-a'))
      ).toBe(true);
      expect(
        isInvalidated(queryClient, bedKeys.detail('user-1', 'bed-b'))
      ).toBe(true);
      expect(isInvalidated(queryClient, locationKeys.layout('loc-1'))).toBe(
        true
      );
      expect(
        isInvalidated(queryClient, layoutCatalogKeys.plant('plant-1', 'public'))
      ).toBe(false);
      expect(
        isInvalidated(
          queryClient,
          layoutCatalogKeys.relations('plant-1', 'public')
        )
      ).toBe(false);
    });

    it.each([
      ['every batch is saved', false],
      ['a batch fails', true]
    ])(
      'refreshes the cultivation log when %s',
      async (_case, lastBatchFails) => {
        const place = vi
          .mocked(batchPlacePlantInstances)
          .mockResolvedValueOnce({ data: [] });
        if (lastBatchFails) {
          place.mockRejectedValueOnce(new ApiError('Server error', 500));
        } else {
          place.mockResolvedValueOnce({ data: [] });
        }
        const queryClient = seededClient();
        const ownLog = cultivationLogKeys.list('user-1', {});
        const otherLog = cultivationLogKeys.list('user-2', {});
        for (const key of [ownLog, otherLog]) {
          queryClient.setQueryData(key, { pages: [], pageParams: [] });
        }
        const cropsByBed = new Map([
          ['bed-a', []],
          ['bed-b', []]
        ]);
        const { result } = renderHook(
          () =>
            useLayoutPlantPlacement({
              locationId: 'loc-1',
              beds: [bed, bedB],
              cropsByBed,
              activeBedId: null
            }),
          {
            wrapper: ({ children }) => (
              <QueryClientProvider client={queryClient}>
                <ToastProvider>{children}</ToastProvider>
              </QueryClientProvider>
            )
          }
        );
        act(() => result.current.selectPalettePlant(plant));
        sowAt(() => result.current, { x: 20, y: 20 });
        sowAt(() => result.current, { x: 220, y: 20 });

        await act(async () => {
          await result.current.save();
        });

        expect(result.current.hasChanges).toBe(lastBatchFails);
        expect(place).toHaveBeenCalledTimes(2);
        expect(isInvalidated(queryClient, ownLog)).toBe(true);
        expect(isInvalidated(queryClient, otherLog)).toBe(false);
      }
    );

    it('invalidates the crops of every saved bed with a single call', async () => {
      vi.mocked(batchPlacePlantInstances).mockResolvedValue({ data: [] });
      const queryClient = seededClient();
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
      const { result } = renderHook(
        () =>
          useLayoutPlantPlacement({
            locationId: 'loc-1',
            beds: [bed, bedB],
            cropsByBed: new Map([
              ['bed-a', []],
              ['bed-b', []]
            ]),
            activeBedId: null
          }),
        {
          wrapper: ({ children }) => (
            <QueryClientProvider client={queryClient}>
              <ToastProvider>{children}</ToastProvider>
            </QueryClientProvider>
          )
        }
      );
      act(() => result.current.selectPalettePlant(plant));
      sowAt(() => result.current, { x: 20, y: 20 });
      sowAt(() => result.current, { x: 220, y: 20 });

      await act(async () => {
        await result.current.save();
      });

      const cropInvalidations = invalidateSpy.mock.calls.filter(
        ([filters]) => filters?.queryKey?.[0] === 'plant-instances'
      );
      expect(cropInvalidations).toHaveLength(1);
    });

    it('discards the draft only after the layout has been read again', async () => {
      vi.mocked(batchPlacePlantInstances).mockResolvedValue({ data: [] });
      const queryClient = createTestQueryClient();
      let releaseLayout: () => void = () => {};
      const readLayout = vi
        .fn<() => Promise<LocationLayoutWithMeta>>()
        .mockResolvedValueOnce(PLAN)
        .mockImplementation(
          () =>
            new Promise((resolve) => {
              releaseLayout = () => resolve(PLAN);
            })
        );
      const { result } = renderHook(
        () => {
          const layout = useQuery({
            queryKey: locationKeys.layout('loc-1'),
            queryFn: readLayout
          });
          const placement = useLayoutPlantPlacement({
            locationId: 'loc-1',
            beds: [bed],
            cropsByBed: new Map([['bed-a', []]]),
            activeBedId: null
          });
          return { layout, placement };
        },
        {
          wrapper: ({ children }) => (
            <QueryClientProvider client={queryClient}>
              <ToastProvider>{children}</ToastProvider>
            </QueryClientProvider>
          )
        }
      );
      await waitFor(() => expect(result.current.layout.isSuccess).toBe(true));
      act(() => result.current.placement.selectPalettePlant(plant));
      sowAt(() => result.current.placement, { x: 20, y: 20 });

      let saving: Promise<unknown> = Promise.resolve();
      act(() => {
        saving = result.current.placement.save();
      });
      await waitFor(() => expect(readLayout).toHaveBeenCalledTimes(2));

      expect(result.current.placement.hasChanges).toBe(true);
      await act(async () => {
        releaseLayout();
        await saving;
      });
      expect(result.current.placement.hasChanges).toBe(false);
    });

    it('undoes and redoes an entire hole in a single action', () => {
      const seedbedBed: ResolvedBed = {
        id: 'seedbed-a',
        name: 'Semillero A',
        width: 100,
        height: 100,
        shape: { kind: 'rectangle' },
        bedType: SEEDBED_TYPE,
        position: { x: 0, y: 0 },
        rotation: 0
      };
      const cropsByBed = new Map<string, readonly CropPlacementItem[]>([
        ['seedbed-a', []]
      ]);
      const queryClient = createTestQueryClient();
      const { result } = renderHook(
        () =>
          useLayoutPlantPlacement({
            locationId: 'loc-1',
            beds: [seedbedBed],
            cropsByBed,
            activeBedId: 'seedbed-a'
          }),
        {
          wrapper: ({ children }: { readonly children: React.ReactNode }) => (
            <QueryClientProvider client={queryClient}>
              <ToastProvider>{children}</ToastProvider>
            </QueryClientProvider>
          )
        }
      );

      act(() => {
        result.current.setToolMode(PLANTING_TOOLS.brush);
        result.current.holeSowing.setSeedsText('3');
      });

      act(() => {
        result.current.holeSowing.placeHole({ x: 30, y: 30 }, seedbedBed, {
          plantId: 'plant-1',
          commonName: 'Tomate',
          scientificName: 'Solanum lycopersicum',
          vitalRadius: 5
        });
      });

      expect(result.current.effectiveCropsByBed.get('seedbed-a')).toHaveLength(
        3
      );
      expect(result.current.canUndo).toBe(true);

      act(() => {
        result.current.undo();
      });

      expect(result.current.effectiveCropsByBed.get('seedbed-a')).toHaveLength(
        0
      );
      expect(result.current.canRedo).toBe(true);

      act(() => {
        result.current.redo();
      });

      expect(result.current.effectiveCropsByBed.get('seedbed-a')).toHaveLength(
        3
      );
    });
  });
});

describe('useLayoutPlantPlacement cursor preview', () => {
  const FREE_HOVER = { global: { x: 20, y: 20 } };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('previews the active plant over the active bed', () => {
    const { result } = renderPlantPlacement();
    act(() => result.current.selectPalettePlant(plant));

    act(() => result.current.cursor.hoverAt(FREE_HOVER));

    expect(result.current.cursor.preview?.bedId).toBe('bed-a');
    expect(result.current.cursor.preview?.items).toHaveLength(1);
  });

  it('clears the cursor preview on reset', () => {
    const { result } = renderPlantPlacement();
    act(() => result.current.selectPalettePlant(plant));
    act(() => result.current.cursor.hoverAt(FREE_HOVER));
    expect(result.current.cursor.preview).not.toBeNull();

    act(() => result.current.reset());
    act(() => result.current.selectPalettePlant(plant));

    expect(result.current.cursor.preview).toBeNull();
  });

  it('moves the preview without touching the draft, the history or the save requests', () => {
    const { result } = renderPlantPlacement();
    act(() => result.current.selectPalettePlant(plant));

    for (let step = 0; step < 50; step += 1) {
      act(() =>
        result.current.cursor.hoverAt({
          global: { x: 10 + step, y: 20 }
        })
      );
    }

    expect(result.current.cursor.preview).not.toBeNull();
    expect(result.current.pendingCount).toBe(0);
    expect(result.current.canUndo).toBe(false);
    expect(batchPlacePlantInstances).not.toHaveBeenCalled();
    expect(batchRemovePlantInstances).not.toHaveBeenCalled();
    expect(batchUpdatePlantInstances).not.toHaveBeenCalled();
  });

  it('adds the free preview entries to the association crops', () => {
    const { result } = renderPlantPlacement();
    act(() => result.current.selectPalettePlant(plant));

    act(() => result.current.cursor.hoverAt(FREE_HOVER));

    expect(
      result.current.associationCropsByBed
        .get('bed-a')
        ?.some((item) => item.id.startsWith('cursor-preview-'))
    ).toBe(true);
  });
});
