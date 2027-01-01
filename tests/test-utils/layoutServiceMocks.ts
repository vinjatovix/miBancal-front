import { vi } from 'vitest';

import { buildCultivationLogPage } from '../fixtures/cultivationLog/buildCultivationLogPage';
import { buildCursorPreviewPlant } from '../fixtures/plants/buildCursorPreviewPlant';

const CATALOG_IDS = ['plant-1', 'plant-2', 'plant-3'];

export function buildLocationsServiceMock() {
  return {
    getLocationLayout: vi.fn(),
    getLocationList: vi.fn().mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
    }),
    updateLocation: vi.fn()
  };
}

export function buildBedsServiceMock() {
  return {
    createBed: vi.fn(),
    deleteBed: vi.fn(),
    getBedForEdit: vi.fn(),
    getBedList: vi.fn().mockResolvedValue([]),
    updateBed: vi.fn()
  };
}

export function buildPlantsServiceMock() {
  return {
    getPlantsByIds: vi.fn(async (ids: readonly string[]) => {
      const plants = ids.map(
        (id) => [id, buildCursorPreviewPlant(id)] as const
      );
      return new Map(plants);
    }),
    getPlantById: vi.fn(async (id: string) => buildCursorPreviewPlant(id)),
    getPlantList: vi.fn().mockResolvedValue({
      data: CATALOG_IDS.map(buildCursorPreviewPlant),
      pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 3 }
    })
  };
}

export function buildPlantInstancesServiceMock() {
  return {
    batchPlacePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
    getAllPlantInstancesByBeds: vi.fn().mockResolvedValue({ data: [] }),
    batchRemovePlantInstances: vi.fn().mockResolvedValue(undefined),
    batchUpdatePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
    transplantPlantInstances: vi.fn()
  };
}

export function buildCultivationLogServiceMock() {
  return {
    getEveryCultivationLogPage: vi
      .fn()
      .mockResolvedValue([buildCultivationLogPage([])])
  };
}
