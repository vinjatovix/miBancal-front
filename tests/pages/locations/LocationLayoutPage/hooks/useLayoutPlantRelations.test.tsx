import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLayoutPlantRelations } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantRelations';
import { getPlantRelationsForPlants } from '../../../../../src/services/plantRelations.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import type { PlantLayoutInfo } from '../../../../../src/types/Plants/PlantLayoutInfo';
import { buildBatchPlantRelation } from '../../../../fixtures/plantRelations/buildPlantRelation';
import { buildPlantLayoutInfo } from '../../../../fixtures/plants/buildPlantLayoutInfo';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { flushBatchedReads } from '../../../../test-utils/flushBatchedReads';

vi.mock('../../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

const mockedGetRelations = vi.mocked(getPlantRelationsForPlants);

type PlantsById = ReadonlyMap<string, PlantLayoutInfo | null>;

interface RelationsProps {
  readonly plantIds: readonly string[];
  readonly plantsById: PlantsById;
}

const FAMILY_RELATION = buildBatchPlantRelation({
  id: 'family-relation',
  source: { scope: 'family', value: 'solanaceae' },
  target: { scope: 'plant', value: 'basil' }
});

const BROADCAST_RELATION = buildBatchPlantRelation({
  id: 'broadcast-relation',
  source: { scope: 'plant', value: 'basil' },
  target: { scope: 'all' }
});

function plantIdsFrom(count: number, prefix = 'plant'): string[] {
  return Array.from(
    { length: count },
    (_, index) => `${prefix}-${String(index).padStart(2, '0')}`
  );
}

function solanaceae(ids: readonly string[]): PlantsById {
  return new Map(
    ids.map((id) => [id, buildPlantLayoutInfo({ id, family: 'solanaceae' })])
  );
}

function wrapperFor(queryClient: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

function renderRelations(
  initialProps: RelationsProps,
  queryClient: QueryClient = createTestQueryClient()
) {
  const view = renderHook(
    ({ plantIds, plantsById }: RelationsProps) =>
      useLayoutPlantRelations(plantIds, plantsById),
    { initialProps, wrapper: wrapperFor(queryClient) }
  );
  return { ...view, queryClient };
}

function requestedIds(): readonly (readonly string[])[] {
  return mockedGetRelations.mock.calls.map(([ids]) => ids);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetRelations.mockResolvedValue([FAMILY_RELATION, BROADCAST_RELATION]);
});

describe('useLayoutPlantRelations', () => {
  it('waits for the plant data before reading its relations', async () => {
    const { result, rerender } = renderRelations({
      plantIds: ['plant-00'],
      plantsById: new Map()
    });

    await flushBatchedReads();
    expect(mockedGetRelations).not.toHaveBeenCalled();
    expect(result.current.relations).toEqual([]);

    rerender({
      plantIds: ['plant-00'],
      plantsById: new Map([['plant-00', null]])
    });

    await waitFor(() => expect(mockedGetRelations).toHaveBeenCalledTimes(1));
  });

  it('reads the relations of 25 resolved plants in one sorted call', async () => {
    const ids = plantIdsFrom(25);

    const { result } = renderRelations({
      plantIds: [...ids].reverse(),
      plantsById: solanaceae(ids)
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(requestedIds()).toEqual([ids]);
  });

  it('joins the relations of every plant without repeats', async () => {
    const ids = plantIdsFrom(3);

    const { result } = renderRelations({
      plantIds: ids,
      plantsById: solanaceae(ids)
    });

    await waitFor(() => expect(result.current.relations).toHaveLength(2));
    expect(result.current.relations.map((relation) => relation.id)).toEqual([
      'family-relation',
      'broadcast-relation'
    ]);
  });

  it('exposes the error and retries every failed plant in one call', async () => {
    const failure = new ApiError('Server error', 500);
    mockedGetRelations.mockRejectedValueOnce(failure);
    const ids = plantIdsFrom(2);

    const { result } = renderRelations({
      plantIds: ids,
      plantsById: solanaceae(ids)
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBe(failure);
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.relations).toHaveLength(2));
    expect(result.current.isError).toBe(false);
    expect(requestedIds()).toEqual([ids, ids]);
  });

  describe('reuse plant by plant', () => {
    it('reads only the relations of a new plant', async () => {
      const ids = plantIdsFrom(25);
      const plantsById = solanaceae([...ids, 'plant-new']);
      const { result, rerender } = renderRelations({
        plantIds: ids,
        plantsById
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      rerender({ plantIds: [...ids, 'plant-new'], plantsById });

      await waitFor(() => expect(requestedIds()).toHaveLength(2));
      expect(requestedIds()[1]).toEqual(['plant-new']);
    });

    it('reads the entry of a new plant even when a relation of its family is cached', async () => {
      const plantsById = solanaceae(['plant-00', 'plant-01']);
      const { result, rerender } = renderRelations({
        plantIds: ['plant-00'],
        plantsById
      });
      await waitFor(() => expect(result.current.relations).toHaveLength(2));

      rerender({ plantIds: ['plant-00', 'plant-01'], plantsById });

      await waitFor(() => expect(requestedIds()).toHaveLength(2));
      expect(requestedIds()[1]).toEqual(['plant-01']);
      expect(result.current.relations.map((relation) => relation.id)).toEqual([
        'family-relation',
        'broadcast-relation'
      ]);
    });

    it('does not read again the same plants in another order', async () => {
      const ids = plantIdsFrom(5);
      const plantsById = solanaceae(ids);
      const { result, rerender } = renderRelations({
        plantIds: ids,
        plantsById
      });
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      rerender({ plantIds: [...ids].reverse(), plantsById });

      expect(result.current.isLoading).toBe(false);
      await flushBatchedReads();
      expect(mockedGetRelations).toHaveBeenCalledTimes(1);
    });
  });
});
