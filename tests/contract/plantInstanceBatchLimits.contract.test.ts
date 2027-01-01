import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchCreateCrops,
  batchRemoveCrops,
  batchUpdateCrops,
  persistPerBed
} from '../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import { MISTAKE_REMOVAL } from '../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftRemovals';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../src/services/plantInstances.service';
import { buildCropPlacementItem } from '../fixtures/plantInstances/buildPlantInstance';
import { validateSchema } from './openApiContract';

vi.mock('../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';
const ITEMS_ABOVE_LIMIT = 1001;

const mockedPlace = vi.mocked(batchPlacePlantInstances);
const mockedUpdate = vi.mocked(batchUpdatePlantInstances);
const mockedRemove = vi.mocked(batchRemovePlantInstances);

function uuid(index: number): string {
  return `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}

function buildCrops(count: number) {
  return Array.from({ length: count }, (_, index) =>
    buildCropPlacementItem({ id: uuid(index), bedId: BED_ID, version: 1 })
  );
}

function sentBodies(mock: { readonly mock: { readonly calls: unknown[][] } }) {
  return mock.mock.calls.map(([body]) => body);
}

function sentItemCount(bodies: readonly unknown[]): number {
  return bodies.reduce<number>(
    (total, body) => total + (body as { items: unknown[] }).items.length,
    0
  );
}

const cases = [
  {
    method: 'POST',
    schema: 'BatchPlacePlantInstancesRequest',
    mock: mockedPlace,
    persist: () =>
      persistPerBed(
        new Map([
          [
            BED_ID,
            buildCrops(ITEMS_ABOVE_LIMIT).map(({ id, plantId, position }) => ({
              id,
              plantId,
              position,
              growthStatus: 'planted' as const,
              sownAt: '2026-12-04'
            }))
          ]
        ]),
        (items, bedId) => batchCreateCrops(bedId, items),
        vi.fn()
      )
  },
  {
    method: 'PATCH',
    schema: 'BatchUpdatePlantInstancesRequest',
    mock: mockedUpdate,
    persist: () =>
      persistPerBed(
        new Map([
          [
            BED_ID,
            buildCrops(ITEMS_ABOVE_LIMIT).map(({ id, version, position }) => ({
              id,
              version,
              position
            }))
          ]
        ]),
        batchUpdateCrops,
        vi.fn()
      )
  },
  {
    method: 'DELETE',
    schema: 'BatchRemovePlantInstancesRequest',
    mock: mockedRemove,
    persist: () =>
      persistPerBed(
        new Map([
          [
            BED_ID,
            buildCrops(ITEMS_ABOVE_LIMIT).map((crop, index) => ({
              id: crop.id,
              crop,
              removal:
                index % 2 === 0
                  ? MISTAKE_REMOVAL
                  : { reason: 'harvested' as const, endedAt: '2026-12-06' }
            }))
          ]
        ]),
        batchRemoveCrops,
        vi.fn()
      )
  }
] as const;

beforeEach(() => {
  vi.clearAllMocks();
  mockedPlace.mockResolvedValue({ data: [] });
  mockedUpdate.mockResolvedValue({ data: [] });
});

describe.each(cases)(
  'batch $method request size limit',
  ({ schema, mock, persist }) => {
    it('sends every item of a bed above the limit in requests that match the contract', async () => {
      await persist();

      const bodies = sentBodies(mock);
      expect(bodies.length).toBeGreaterThan(1);
      expect(sentItemCount(bodies)).toBe(ITEMS_ABOVE_LIMIT);
      for (const body of bodies) {
        expect(validateSchema(schema, body)).toEqual([]);
      }
    });

    it('would break the contract if all the items went in a single request', async () => {
      await persist();

      const items = sentBodies(mock).flatMap(
        (body) => (body as { items: unknown[] }).items
      );
      const [firstBody] = sentBodies(mock) as Record<string, unknown>[];

      expect(validateSchema(schema, { ...firstBody, items })).not.toEqual([]);
    });
  }
);
