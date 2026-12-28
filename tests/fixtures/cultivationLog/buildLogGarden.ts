import type { LogGarden } from '../../../src/pages/cultivationLog/hooks/useLogGarden';
import type { Bed } from '../../../src/types/Bed/Bed';
import type { PlantInstanceResponse } from '../../../src/types/PlantInstance/PlantInstance';
import type { PlantSummary } from '../../../src/types/Plants/PlantSummary';
import {
  buildLogGardenIndex,
  type LogGardenSources
} from '../../../src/pages/cultivationLog/utils/logGarden';
import { buildBed } from '../beds/buildBed';
import { buildPlantInstance } from '../plantInstances/buildPlantInstance';
import { buildPlant } from '../plants/buildPlant';
import {
  LOG_BEAN_ID,
  LOG_BED_ID,
  LOG_CROP_ID,
  LOG_OTHER_BED_ID,
  LOG_TOMATO_ID
} from './buildCultivationLogEntry';

export function buildLogCropInstance(
  overrides: Partial<PlantInstanceResponse> = {}
): PlantInstanceResponse {
  return buildPlantInstance({
    id: LOG_CROP_ID,
    bedId: LOG_BED_ID,
    plantId: LOG_TOMATO_ID,
    growthStatus: 'growing',
    instanceStatus: 'active',
    sownAt: '2026-04-03',
    variety: 'Cherry',
    ...overrides
  });
}

export function buildLogBed(overrides: Partial<Bed> = {}): Bed {
  return buildBed({
    id: LOG_BED_ID,
    name: 'Bancal norte',
    plantInstances: [buildLogCropInstance()],
    ...overrides
  });
}

export function buildOtherLogBed(overrides: Partial<Bed> = {}): Bed {
  return buildLogBed({
    id: LOG_OTHER_BED_ID,
    name: 'Bancal sur',
    plantInstances: [],
    ...overrides
  });
}

export function buildPlantSummary(
  id: string,
  primary: string,
  overrides: Partial<PlantSummary> = {}
): PlantSummary {
  const { identity } = buildPlant();
  return {
    id,
    identity: { ...identity, name: { primary, aliases: [] } },
    status: 'ACTIVE',
    ...overrides
  };
}

export const LOG_PLANTS: ReadonlyMap<string, PlantSummary> = new Map([
  [LOG_TOMATO_ID, buildPlantSummary(LOG_TOMATO_ID, 'Tomate')],
  [LOG_BEAN_ID, buildPlantSummary(LOG_BEAN_ID, 'Judía')]
]);

export function buildLogGardenSources(
  overrides: Partial<LogGardenSources> = {}
): LogGardenSources {
  return {
    beds: [buildLogBed(), buildOtherLogBed()],
    kept: [],
    discarded: [],
    plants: LOG_PLANTS,
    ...overrides
  };
}

export function buildLogIndex(overrides: Partial<LogGardenSources> = {}) {
  return buildLogGardenIndex(buildLogGardenSources(overrides));
}

export function buildLogGardenState(
  overrides: Partial<LogGarden> = {},
  sources: Partial<LogGardenSources> = {}
): LogGarden {
  return {
    ...buildLogIndex(sources),
    plantsById: LOG_PLANTS,
    status: 'success',
    bedsError: null,
    isHistoryLoading: false,
    historyError: null,
    arePlantsLoading: false,
    plantsError: null,
    hasNoBeds: false,
    isSharedLoading: false,
    sharedError: null,
    locationsById: new Map(),
    retryBeds: () => undefined,
    retryHistory: () => undefined,
    retryPlants: () => undefined,
    retryShared: () => undefined,
    ...overrides
  };
}
