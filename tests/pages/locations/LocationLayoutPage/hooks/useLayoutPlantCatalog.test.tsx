import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLayoutPlantCatalog } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantCatalog';
import { getPlantsByIds } from '../../../../../src/services/plants.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { buildPlantLayoutInfo } from '../../../../fixtures/plants/buildPlantLayoutInfo';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { flushBatchedReads } from '../../../../test-utils/flushBatchedReads';

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn()
}));

const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);

const MISSING_PLANT_ID = 'plant-missing';

function plantIdsFrom(count: number, prefix = 'plant'): string[] {
  return Array.from(
    { length: count },
    (_, index) => `${prefix}-${String(index).padStart(2, '0')}`
  );
}

function serveKnownPlants(): void {
  mockedGetPlantsByIds.mockImplementation((ids) =>
    Promise.resolve(
      new Map(
        ids
          .filter((id) => id !== MISSING_PLANT_ID)
          .map((id) => [id, buildPlantLayoutInfo({ id })])
      )
    )
  );
}

function wrapperFor(queryClient: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

function renderCatalog(
  initialIds: readonly string[],
  queryClient: QueryClient = createTestQueryClient()
) {
  const view = renderHook(
    ({ ids }: { ids: readonly string[] }) => useLayoutPlantCatalog(ids),
    { initialProps: { ids: initialIds }, wrapper: wrapperFor(queryClient) }
  );
  return { ...view, queryClient };
}

function requestedIds(): readonly (readonly string[])[] {
  return mockedGetPlantsByIds.mock.calls.map(([ids]) => ids);
}

beforeEach(() => {
  vi.clearAllMocks();
  serveKnownPlants();
});

describe('useLayoutPlantCatalog', () => {
  it('reads unique and sorted plant ids in one call', async () => {
    const ids = plantIdsFrom(25);

    const { result } = renderCatalog([...ids, ...ids].reverse());

    await waitFor(() => expect(result.current.plantsById.size).toBe(25));
    expect(requestedIds()).toEqual([ids]);
    expect(result.current.plantsById.get('plant-00')).toEqual(
      buildPlantLayoutInfo({ id: 'plant-00' })
    );
  });

  it('stores null for a plant the server omits', async () => {
    const { result } = renderCatalog(['plant-00', MISSING_PLANT_ID]);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.plantsById.get(MISSING_PLANT_ID)).toBeNull();
    expect(result.current.plantsById.has('plant-00')).toBe(true);
  });

  it('only contains resolved plants while loading', async () => {
    let release: () => void = () => {};
    mockedGetPlantsByIds.mockImplementation(
      (ids) =>
        new Promise((resolve) => {
          release = () =>
            resolve(
              new Map(ids.map((id) => [id, buildPlantLayoutInfo({ id })]))
            );
        })
    );

    const { result } = renderCatalog(['plant-00']);

    await waitFor(() => expect(mockedGetPlantsByIds).toHaveBeenCalled());
    expect(result.current.isLoading).toBe(true);
    expect(result.current.plantsById.size).toBe(0);
    act(() => release());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.plantsById.size).toBe(1);
  });

  it('exposes the error and retries every failed plant in one call', async () => {
    const failure = new ApiError('Server error', 500);
    mockedGetPlantsByIds.mockRejectedValueOnce(failure);

    const { result } = renderCatalog(['plant-01', 'plant-00']);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBe(failure);
    expect(result.current.plantsById.size).toBe(0);

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.plantsById.size).toBe(2));
    expect(result.current.isError).toBe(false);
    expect(requestedIds()).toEqual([
      ['plant-00', 'plant-01'],
      ['plant-00', 'plant-01']
    ]);
  });

  it('does not read anything without plants', async () => {
    const { result } = renderCatalog([]);

    expect(result.current.isLoading).toBe(false);
    expect(result.current.plantsById.size).toBe(0);
    await flushBatchedReads();
    expect(mockedGetPlantsByIds).not.toHaveBeenCalled();
  });

  describe('reuse plant by plant', () => {
    it('reads only the new plant after the first 25 resolve', async () => {
      const ids = plantIdsFrom(25);
      const { result, rerender } = renderCatalog(ids);
      await waitFor(() => expect(result.current.plantsById.size).toBe(25));

      rerender({ ids: [...ids, 'plant-new'] });

      await waitFor(() => expect(result.current.plantsById.size).toBe(26));
      expect(requestedIds()).toEqual([ids, ['plant-new']]);
    });

    it('does not read again a plant already loaded', async () => {
      const ids = plantIdsFrom(3);
      const { result, rerender } = renderCatalog(ids);
      await waitFor(() => expect(result.current.plantsById.size).toBe(3));

      rerender({ ids: [ids[1], ids[0], ids[1]] });

      expect(result.current.plantsById.size).toBe(2);
      await flushBatchedReads();
      expect(requestedIds()).toEqual([ids]);
    });

    it('reads each plant once for two catalogs mounted at the same time', async () => {
      const queryClient = createTestQueryClient();
      const first = renderCatalog(['plant-00', 'plant-01'], queryClient);
      const second = renderCatalog(['plant-01', 'plant-02'], queryClient);

      await waitFor(() =>
        expect(second.result.current.plantsById.size).toBe(2)
      );
      expect(first.result.current.plantsById.size).toBe(2);
      expect(requestedIds()).toEqual([['plant-00', 'plant-01', 'plant-02']]);
    });

    it('does not read again a plant the server omitted', async () => {
      const { result, rerender } = renderCatalog([MISSING_PLANT_ID]);
      await waitFor(() =>
        expect(result.current.plantsById.get(MISSING_PLANT_ID)).toBeNull()
      );

      rerender({ ids: [MISSING_PLANT_ID, MISSING_PLANT_ID] });

      expect(result.current.plantsById.get(MISSING_PLANT_ID)).toBeNull();
      await flushBatchedReads();
      expect(mockedGetPlantsByIds).toHaveBeenCalledTimes(1);
    });

    it('reads only the 5 new plants of a second location', async () => {
      const queryClient = createTestQueryClient();
      const shared = plantIdsFrom(20);
      const firstLocation = renderCatalog(
        [...shared, ...plantIdsFrom(5, 'first')],
        queryClient
      );
      await waitFor(() =>
        expect(firstLocation.result.current.plantsById.size).toBe(25)
      );
      firstLocation.unmount();

      const newPlants = plantIdsFrom(5, 'second');
      const secondLocation = renderCatalog(
        [...shared, ...newPlants],
        queryClient
      );

      await waitFor(() =>
        expect(secondLocation.result.current.plantsById.size).toBe(25)
      );
      expect(requestedIds()).toHaveLength(2);
      expect(requestedIds()[1]).toEqual(newPlants);
    });
  });
});
