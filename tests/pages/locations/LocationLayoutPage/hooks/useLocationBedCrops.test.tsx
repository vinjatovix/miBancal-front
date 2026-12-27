import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { useLocationBedCrops } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationBedCrops';
import {
  getAllPlantInstancesByBeds,
  type PlantInstanceListResult
} from '../../../../../src/services/plantInstances.service';
import { getPlantsByIds } from '../../../../../src/services/plants.service';
import { useAuth } from '../../../../../src/shared/auth/useAuth';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { invalidateBedCrops } from '../../../../../src/shared/reactQuery/plantInstanceKeys';
import type {
  LayoutCrop,
  PlacedBedSummary
} from '../../../../../src/types/Location/LocationLayout';
import {
  buildLayoutCrop,
  buildPlacedBed
} from '../../../../fixtures/locations/buildLocationLayout';
import { buildPlantInstance } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildPlantLayoutInfo } from '../../../../fixtures/plants/buildPlantLayoutInfo';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { flushBatchedReads } from '../../../../test-utils/flushBatchedReads';

vi.mock('../../../../../src/shared/auth/useAuth', () => ({
  useAuth: vi.fn(() => ({ user: { id: 'user-1' } }))
}));

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  getAllPlantInstancesByBeds: vi.fn()
}));

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn()
}));

const mockedGetCrops = vi.mocked(getAllPlantInstancesByBeds);
const mockedGetPlants = vi.mocked(getPlantsByIds);
const mockedUseAuth = vi.mocked(useAuth);

const MISSING_PLANT_ID = 'plant-missing';

function bed(id: string, x = 0): ResolvedBed {
  return {
    id,
    name: id,
    width: 100,
    height: 200,
    shape: { kind: 'rectangle' },
    position: { x, y: 0 },
    rotation: 0
  };
}

function crop(
  id: string,
  bedId: string,
  plantId: string,
  instanceStatus: 'active' | 'removed' = 'active'
) {
  return buildPlantInstance({ id, bedId, plantId, instanceStatus });
}

function serveKnownPlants(): void {
  mockedGetPlants.mockImplementation((ids) =>
    Promise.resolve(
      new Map(
        ids
          .filter((id) => id !== MISSING_PLANT_ID)
          .map((id) => [
            id,
            buildPlantLayoutInfo({ id, primaryName: `Name ${id}` })
          ])
      )
    )
  );
}

function wrapperFor(queryClient: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

function serverBed(
  id: string,
  crops: readonly LayoutCrop[] = []
): PlacedBedSummary {
  return buildPlacedBed({ id, name: id, crops });
}

function layoutCrop(id: string, plantId: string): LayoutCrop {
  return buildLayoutCrop({ id, plantId });
}

interface BedCropsProps {
  readonly beds: readonly ResolvedBed[];
  readonly serverPlacedBeds: readonly PlacedBedSummary[];
}

function renderBedCrops(
  initialBeds: readonly ResolvedBed[],
  serverPlacedBeds: readonly PlacedBedSummary[] = []
) {
  const queryClient = createTestQueryClient();
  const view = renderHook(
    ({ beds, serverPlacedBeds: placed }: BedCropsProps) =>
      useLocationBedCrops(beds, placed),
    {
      initialProps: { beds: initialBeds, serverPlacedBeds },
      wrapper: wrapperFor(queryClient)
    }
  );
  return { ...view, queryClient };
}

function cropIds(
  cropsByBed: ReadonlyMap<string, readonly { id: string }[]>,
  bedId: string
): readonly string[] | undefined {
  return cropsByBed.get(bedId)?.map((item) => item.id);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedUseAuth.mockReturnValue({ user: { id: 'user-1' } } as ReturnType<
    typeof useAuth
  >);
  serveKnownPlants();
});

describe('useLocationBedCrops with crops from the layout', () => {
  const SERVER_BEDS = [
    serverBed('bed-a', [
      layoutCrop('c1', 'plant-1'),
      layoutCrop('c2', MISSING_PLANT_ID)
    ]),
    serverBed('bed-b', [layoutCrop('c3', 'plant-2')])
  ];

  it('takes the crops of beds placed on the server from the layout without reading crops', async () => {
    const { result } = renderBedCrops(
      [bed('bed-a'), bed('bed-b')],
      SERVER_BEDS
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(mockedGetCrops).not.toHaveBeenCalled();
    const bedA = result.current.cropsByBed.get('bed-a') ?? [];
    expect(bedA.map((item) => item.bedId)).toEqual(['bed-a', 'bed-a']);
    expect(bedA.map((item) => item.commonName)).toEqual([
      'Name plant-1',
      MISSING_PLANT_ID
    ]);
    expect(cropIds(result.current.cropsByBed, 'bed-b')).toEqual(['c3']);
  });

  it('gives an empty list to a placed bed without crops', async () => {
    const { result } = renderBedCrops([bed('bed-a')], [serverBed('bed-a')]);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(cropIds(result.current.cropsByBed, 'bed-a')).toEqual([]);
    expect(mockedGetCrops).not.toHaveBeenCalled();
    expect(mockedGetPlants).not.toHaveBeenCalled();
  });

  it('reads in one batch only the beds placed in the draft, keeping active crops', async () => {
    mockedGetCrops.mockResolvedValue({
      data: [
        crop('c9', 'bed-new', 'plant-3'),
        crop('c10', 'bed-new', 'plant-4', 'removed')
      ]
    });

    const { result } = renderBedCrops(
      [bed('bed-a'), bed('bed-new'), bed('bed-b')],
      SERVER_BEDS
    );

    await waitFor(() =>
      expect(cropIds(result.current.cropsByBed, 'bed-new')).toEqual(['c9'])
    );
    expect(mockedGetCrops).toHaveBeenCalledTimes(1);
    expect(mockedGetCrops).toHaveBeenCalledWith(['bed-new']);
    expect(cropIds(result.current.cropsByBed, 'bed-a')).toEqual(['c1', 'c2']);
  });

  it('reads two beds placed in the draft in one sorted call', async () => {
    mockedGetCrops.mockResolvedValue({ data: [] });

    const { result } = renderBedCrops(
      [bed('bed-z'), bed('bed-a'), bed('bed-y')],
      [serverBed('bed-a')]
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(mockedGetCrops).toHaveBeenCalledTimes(1);
    expect(mockedGetCrops).toHaveBeenCalledWith(['bed-y', 'bed-z']);
  });

  it('does not read crops when a bed placed on the server moves or turns', async () => {
    const { result, rerender } = renderBedCrops(
      [bed('bed-a'), bed('bed-b')],
      SERVER_BEDS
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rerender({
      beds: [bed('bed-b', 300), { ...bed('bed-a', 50), rotation: 90 }],
      serverPlacedBeds: SERVER_BEDS
    });

    await flushBatchedReads();
    expect(result.current.isLoading).toBe(false);
    expect(mockedGetCrops).not.toHaveBeenCalled();
    expect(mockedGetPlants).toHaveBeenCalledTimes(1);
  });

  it('drops the crops of a draft-only bed taken off the plan without new reads', async () => {
    mockedGetCrops.mockResolvedValue({
      data: [crop('c9', 'bed-new', 'plant-3')]
    });
    const { result, rerender } = renderBedCrops(
      [bed('bed-a'), bed('bed-new')],
      SERVER_BEDS
    );
    await waitFor(() =>
      expect(cropIds(result.current.cropsByBed, 'bed-new')).toEqual(['c9'])
    );

    rerender({ beds: [bed('bed-a')], serverPlacedBeds: SERVER_BEDS });

    await waitFor(() =>
      expect(result.current.cropsByBed.has('bed-new')).toBe(false)
    );
    expect(mockedGetCrops).toHaveBeenCalledTimes(1);
    expect(cropIds(result.current.cropsByBed, 'bed-a')).toEqual(['c1', 'c2']);
  });

  it('reads the plants of both origins once each', async () => {
    mockedGetCrops.mockResolvedValue({
      data: [
        crop('c9', 'bed-new', 'plant-3'),
        crop('c10', 'bed-new', 'plant-1')
      ]
    });

    const { result } = renderBedCrops(
      [bed('bed-a'), bed('bed-b'), bed('bed-new')],
      SERVER_BEDS
    );

    await waitFor(() =>
      expect(result.current.cropsByBed.get('bed-new')?.[0].commonName).toBe(
        'Name plant-3'
      )
    );
    const requestedPlantIds = mockedGetPlants.mock.calls.flatMap(
      ([ids]) => ids
    );
    expect(requestedPlantIds.toSorted()).toEqual([
      'plant-1',
      'plant-2',
      'plant-3',
      MISSING_PLANT_ID
    ]);
  });

  it('waits for the batch read only when a bed is placed in the draft', async () => {
    let releaseCrops: (value: PlantInstanceListResult) => void = () => {};
    mockedGetCrops.mockImplementation(
      () =>
        new Promise((resolve) => {
          releaseCrops = resolve;
        })
    );
    const { result, rerender } = renderBedCrops([bed('bed-a')], SERVER_BEDS);
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rerender({
      beds: [bed('bed-a'), bed('bed-new')],
      serverPlacedBeds: SERVER_BEDS
    });

    await waitFor(() => expect(result.current.isLoading).toBe(true));
    await act(async () => {
      releaseCrops({ data: [] });
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
  });

  it('exposes the batch read error and retries it', async () => {
    const failure = new ApiError('Server error', 500);
    mockedGetCrops
      .mockRejectedValueOnce(failure)
      .mockResolvedValue({ data: [crop('c9', 'bed-new', 'plant-3')] });

    const { result } = renderBedCrops(
      [bed('bed-a'), bed('bed-new')],
      SERVER_BEDS
    );

    await waitFor(() => expect(result.current.cropsError).toBe(failure));
    expect(cropIds(result.current.cropsByBed, 'bed-a')).toEqual(['c1', 'c2']);
    act(() => result.current.retryCrops());
    await waitFor(() =>
      expect(cropIds(result.current.cropsByBed, 'bed-new')).toEqual(['c9'])
    );
    expect(result.current.cropsError).toBeNull();
  });

  it('does not read crops of a draft-only bed without a user', async () => {
    mockedUseAuth.mockReturnValue({ user: null } as unknown as ReturnType<
      typeof useAuth
    >);

    renderBedCrops([bed('bed-a'), bed('bed-new')], SERVER_BEDS);

    await flushBatchedReads();
    expect(mockedGetCrops).not.toHaveBeenCalled();
  });
});

describe('useLocationBedCrops entry day of the crops', () => {
  it('takes the entry day from the layout for a bed placed on the server', async () => {
    const placed = serverBed('bed-a', [
      buildLayoutCrop({ id: 'c1', plantId: 'plant-1', enteredAt: '2026-04-02' })
    ]);

    const { result } = renderBedCrops([bed('bed-a')], [placed]);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.cropsByBed.get('bed-a')?.[0].enteredAt).toBe(
      '2026-04-02'
    );
  });

  it('derives the entry day from the latest transplant for a draft-only bed', async () => {
    mockedGetCrops.mockResolvedValue({
      data: [
        buildPlantInstance({
          id: 'c1',
          bedId: 'bed-new',
          plantId: 'plant-1',
          sownAt: '2026-03-01',
          transplantedAt: '2026-04-20'
        })
      ]
    });

    const { result } = renderBedCrops([bed('bed-new')]);

    await waitFor(() =>
      expect(cropIds(result.current.cropsByBed, 'bed-new')).toEqual(['c1'])
    );
    expect(result.current.cropsByBed.get('bed-new')?.[0].enteredAt).toBe(
      '2026-04-20'
    );
    expect(mockedGetCrops).toHaveBeenCalledTimes(1);
  });
});

describe('useLocationBedCrops with beds placed only in the draft', () => {
  it('reads the crops of every bed in one sorted call', async () => {
    mockedGetCrops.mockResolvedValue({
      data: [crop('c1', 'bed-b', 'plant-1'), crop('c2', 'bed-a', 'plant-2')]
    });

    const { result } = renderBedCrops([
      bed('bed-b'),
      bed('bed-a'),
      bed('bed-c')
    ]);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(mockedGetCrops).toHaveBeenCalledTimes(1);
    expect(mockedGetCrops).toHaveBeenCalledWith(['bed-a', 'bed-b', 'bed-c']);
    expect(cropIds(result.current.cropsByBed, 'bed-a')).toEqual(['c2']);
    expect(cropIds(result.current.cropsByBed, 'bed-b')).toEqual(['c1']);
    expect(cropIds(result.current.cropsByBed, 'bed-c')).toEqual([]);
  });

  it('keeps only active crops resolved with their plant data', async () => {
    mockedGetCrops.mockResolvedValue({
      data: [
        crop('c1', 'bed-a', 'plant-1'),
        crop('c2', 'bed-a', MISSING_PLANT_ID),
        crop('c3', 'bed-a', 'plant-3', 'removed')
      ]
    });

    const { result } = renderBedCrops([bed('bed-a')]);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    const crops = result.current.cropsByBed.get('bed-a') ?? [];
    expect(crops.map((item) => item.commonName)).toEqual([
      'Name plant-1',
      MISSING_PLANT_ID
    ]);
    expect(mockedGetPlants).toHaveBeenCalledTimes(1);
    expect(mockedGetPlants).toHaveBeenCalledWith(['plant-1', MISSING_PLANT_ID]);
  });

  it('stays loading until both the crops and their plants arrive', async () => {
    let releasePlants: () => void = () => {};
    mockedGetCrops.mockResolvedValue({
      data: [crop('c1', 'bed-a', 'plant-1')]
    });
    mockedGetPlants.mockImplementation(
      (ids) =>
        new Promise((resolve) => {
          releasePlants = () =>
            resolve(
              new Map(ids.map((id) => [id, buildPlantLayoutInfo({ id })]))
            );
        })
    );

    const { result } = renderBedCrops([bed('bed-a')]);

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(mockedGetPlants).toHaveBeenCalled());
    expect(result.current.isLoading).toBe(true);
    act(() => releasePlants());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
  });

  it('shows only the new location when the previous read arrives late', async () => {
    let releaseFirst: (value: PlantInstanceListResult) => void = () => {};
    mockedGetCrops
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            releaseFirst = resolve;
          })
      )
      .mockResolvedValueOnce({ data: [crop('c2', 'bed-new', 'plant-2')] });

    const { result, rerender } = renderBedCrops([bed('bed-old')]);
    await waitFor(() => expect(mockedGetCrops).toHaveBeenCalledTimes(1));
    rerender({ beds: [bed('bed-new')], serverPlacedBeds: [] });
    await waitFor(() =>
      expect(cropIds(result.current.cropsByBed, 'bed-new')).toEqual(['c2'])
    );
    await act(async () => {
      releaseFirst({ data: [crop('c1', 'bed-old', 'plant-1')] });
    });

    expect([...result.current.cropsByBed.keys()]).toEqual(['bed-new']);
    expect(cropIds(result.current.cropsByBed, 'bed-new')).toEqual(['c2']);
  });

  it('does not read anything without beds', async () => {
    const { result } = renderBedCrops([]);

    expect(result.current.isLoading).toBe(false);
    await flushBatchedReads();
    expect(mockedGetCrops).not.toHaveBeenCalled();
    expect(mockedGetPlants).not.toHaveBeenCalled();
  });

  it('does not read anything without a user', async () => {
    mockedUseAuth.mockReturnValue({ user: null } as unknown as ReturnType<
      typeof useAuth
    >);

    renderBedCrops([bed('bed-a')]);

    await flushBatchedReads();
    expect(mockedGetCrops).not.toHaveBeenCalled();
    expect(mockedGetPlants).not.toHaveBeenCalled();
  });

  it('does not read plants when no crop is active', async () => {
    mockedGetCrops.mockResolvedValue({
      data: [crop('c1', 'bed-a', 'plant-1', 'removed')]
    });

    const { result } = renderBedCrops([bed('bed-a')]);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await flushBatchedReads();
    expect(mockedGetPlants).not.toHaveBeenCalled();
  });

  it('does not read again when beds move or change order', async () => {
    mockedGetCrops.mockResolvedValue({
      data: [crop('c1', 'bed-a', 'plant-1')]
    });
    const { result, rerender } = renderBedCrops([bed('bed-a'), bed('bed-b')]);
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rerender({
      beds: [bed('bed-b', 300), bed('bed-a', 50)],
      serverPlacedBeds: []
    });

    await flushBatchedReads();
    expect(result.current.isLoading).toBe(false);
    expect(mockedGetCrops).toHaveBeenCalledTimes(1);
    expect(mockedGetPlants).toHaveBeenCalledTimes(1);
  });

  it('reloads the crops when one of the beds is invalidated', async () => {
    mockedGetCrops
      .mockResolvedValueOnce({ data: [crop('c1', 'bed-a', 'plant-1')] })
      .mockResolvedValue({
        data: [crop('c1', 'bed-a', 'plant-1'), crop('c2', 'bed-a', 'plant-1')]
      });
    const { result, queryClient } = renderBedCrops([
      bed('bed-a'),
      bed('bed-b')
    ]);
    await waitFor(() =>
      expect(cropIds(result.current.cropsByBed, 'bed-a')).toEqual(['c1'])
    );

    await act(() => invalidateBedCrops(queryClient, 'user-1', ['bed-b']));

    await waitFor(() =>
      expect(cropIds(result.current.cropsByBed, 'bed-a')).toEqual(['c1', 'c2'])
    );
    expect(mockedGetPlants).toHaveBeenCalledTimes(1);
  });

  it('exposes the crops error and retries it', async () => {
    const failure = new ApiError('Server error', 500);
    mockedGetCrops
      .mockRejectedValueOnce(failure)
      .mockResolvedValue({ data: [crop('c1', 'bed-a', 'plant-1')] });

    const { result } = renderBedCrops([bed('bed-a')]);

    await waitFor(() => expect(result.current.cropsError).toBe(failure));
    act(() => result.current.retryCrops());
    await waitFor(() =>
      expect(cropIds(result.current.cropsByBed, 'bed-a')).toEqual(['c1'])
    );
    expect(result.current.cropsError).toBeNull();
  });

  it('exposes the plants error and retries it', async () => {
    const failure = new ApiError('Server error', 500);
    mockedGetCrops.mockResolvedValue({
      data: [crop('c1', 'bed-a', 'plant-1')]
    });
    mockedGetPlants.mockRejectedValueOnce(failure);

    const { result } = renderBedCrops([bed('bed-a')]);

    await waitFor(() => expect(result.current.plantsError).toBe(failure));
    expect(cropIds(result.current.cropsByBed, 'bed-a')).toEqual(['c1']);
    act(() => result.current.retryPlants());
    await waitFor(() => expect(result.current.plantsError).toBeNull());
    expect(result.current.cropsByBed.get('bed-a')?.[0].commonName).toBe(
      'Name plant-1'
    );
  });
});

describe('useLocationBedCrops with crops without a position', () => {
  it('sends a layout crop without position to the unplaced crops', async () => {
    const unplaced = omitKeys(layoutCrop('c-unplaced', 'plant-1'), [
      'position'
    ]);
    const { result } = renderBedCrops(
      [bed('bed-a')],
      [serverBed('bed-a', [unplaced, layoutCrop('c-placed', 'plant-1')])]
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(cropIds(result.current.unplacedByBed, 'bed-a')).toEqual([
      'c-unplaced'
    ]);
    expect(cropIds(result.current.cropsByBed, 'bed-a')).toEqual(['c-placed']);
  });

  it('sends an instance without position of a draft-only bed to the unplaced crops', async () => {
    mockedGetCrops.mockResolvedValue({
      data: [
        buildPlantInstance({
          id: 'c-draft',
          bedId: 'bed-new',
          plantId: 'plant-1',
          position: undefined
        })
      ]
    });

    const { result } = renderBedCrops([bed('bed-new')]);

    await waitFor(() =>
      expect(cropIds(result.current.unplacedByBed, 'bed-new')).toEqual([
        'c-draft'
      ])
    );
    expect(cropIds(result.current.cropsByBed, 'bed-new')).toEqual([]);
  });

  it('gives every bed an entry in both maps', async () => {
    const { result } = renderBedCrops(
      [bed('bed-a'), bed('bed-b')],
      [serverBed('bed-a'), serverBed('bed-b')]
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(cropIds(result.current.cropsByBed, 'bed-b')).toEqual([]);
    expect(cropIds(result.current.unplacedByBed, 'bed-a')).toEqual([]);
    expect(cropIds(result.current.unplacedByBed, 'bed-b')).toEqual([]);
  });
});
