import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCultivationLog } from '../../../../src/pages/cultivationLog/hooks/useCultivationLog';
import { NAME_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import { getAnomalyCatalogSummaries } from '../../../../src/services/anomalies.service';
import { getBedList } from '../../../../src/services/beds.service';
import { getCropHistory } from '../../../../src/services/cropHistory.service';
import { CROP_HISTORY_KINDS } from '../../../../src/services/cropHistoryListQuery';
import { getCultivationLogPage } from '../../../../src/services/cultivationLog.service';
import { getGardenInputCatalog } from '../../../../src/services/gardenInputs.service';
import { getPlantSummariesByIds } from '../../../../src/services/plants.service';
import type { CultivationLogEntry } from '../../../../src/types/CultivationLog/CultivationLogEntry';
import { buildAnomalySummary } from '../../../fixtures/anomalies/buildAnomalySummary';
import {
  buildBedHarvestEntry,
  buildFertilizationEntry,
  buildHarvestEntry,
  buildRecoveryEntry,
  buildWateringEntry,
  LOG_DELETED_BED_ID,
  LOG_RETIRED_CROP_ID,
  LOG_TOMATO_ID,
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  buildLogBed,
  LOG_PLANTS
} from '../../../fixtures/cultivationLog/buildLogGarden';
import { NETTLE } from '../../../fixtures/cultivationLog/buildLogNames';
import { RECORDED_NAMES } from '../../../fixtures/cultivationLog/recordedNames';
import {
  createLogHookHarness,
  signInLogUser
} from '../cultivationLogHookHarness';

vi.mock('../../../../src/services/cultivationLog.service', () => ({
  getCultivationLogPage: vi.fn()
}));
vi.mock('../../../../src/services/beds.service', () => ({
  getBedList: vi.fn()
}));
vi.mock('../../../../src/services/locations.service', () => ({
  getAllLocations: vi.fn().mockResolvedValue([])
}));
vi.mock('../../../../src/services/cropHistory.service', () => ({
  getCropHistory: vi.fn()
}));
vi.mock('../../../../src/services/plants.service', () => ({
  getPlantSummariesByIds: vi.fn()
}));
vi.mock('../../../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));
vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn()
}));

const mocks = {
  getCultivationLogPage: vi.mocked(getCultivationLogPage),
  getBedList: vi.mocked(getBedList),
  getCropHistory: vi.mocked(getCropHistory),
  getPlantSummariesByIds: vi.mocked(getPlantSummariesByIds),
  getGardenInputCatalog: vi.mocked(getGardenInputCatalog),
  getAnomalyCatalogSummaries: vi.mocked(getAnomalyCatalogSummaries)
};

const NAME_LOOKUPS = [
  mocks.getBedList,
  mocks.getCropHistory,
  mocks.getPlantSummariesByIds,
  mocks.getGardenInputCatalog,
  mocks.getAnomalyCatalogSummaries
];

function renderLog() {
  const { wrapper } = createLogHookHarness();
  return renderHook(() => useCultivationLog({}), { wrapper });
}

const UNKNOWN_GARDEN = {
  ...RECORDED_NAMES,
  bedId: LOG_DELETED_BED_ID
};

const UNKNOWN_CROP = {
  ...UNKNOWN_GARDEN,
  plantInstanceId: LOG_RETIRED_CROP_ID
};

function entriesOfAnUnknownGarden(count: number): CultivationLogEntry[] {
  const kinds = [
    (id: string) => buildHarvestEntry({ ...UNKNOWN_CROP, id }),
    (id: string) => buildBedHarvestEntry({ ...UNKNOWN_GARDEN, id }),
    (id: string) => buildFertilizationEntry({ ...UNKNOWN_GARDEN, id }),
    (id: string) => buildRecoveryEntry({ ...UNKNOWN_CROP, id }),
    (id: string) => buildWateringEntry({ ...UNKNOWN_GARDEN, id })
  ];
  return Array.from({ length: count }, (_, index) =>
    kinds[index % kinds.length](logEntryId(index + 1))
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
  mocks.getBedList.mockResolvedValue([buildLogBed()]);
  mocks.getCropHistory.mockResolvedValue([]);
  mocks.getPlantSummariesByIds.mockResolvedValue(LOG_PLANTS);
  mocks.getGardenInputCatalog.mockResolvedValue([NETTLE]);
  mocks.getAnomalyCatalogSummaries.mockResolvedValue([buildAnomalySummary()]);
});

describe('useCultivationLog with recorded names', () => {
  it('asks for the recorded species without active beds', async () => {
    mocks.getBedList.mockResolvedValue([]);
    mocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([buildHarvestEntry(UNKNOWN_CROP)])
    );

    const { result } = renderLog();

    await waitFor(() =>
      expect(result.current.views[0]?.species).toEqual({
        status: NAME_STATUSES.found,
        value: 'Tomate'
      })
    );
    expect(mocks.getPlantSummariesByIds).toHaveBeenCalledWith([LOG_TOMATO_ID]);
    expect(mocks.getCropHistory).not.toHaveBeenCalled();
  });

  it.each([5, 25])(
    'asks for the same names with %i entries of an unknown garden',
    async (count) => {
      mocks.getBedList.mockResolvedValue([buildLogBed({ plantInstances: [] })]);
      mocks.getCultivationLogPage.mockResolvedValue(
        buildCultivationLogPage(entriesOfAnUnknownGarden(count))
      );

      const { result } = renderLog();

      await waitFor(() =>
        expect(result.current.views[0]?.species).toEqual({
          status: NAME_STATUSES.found,
          value: 'Tomate'
        })
      );
      await waitFor(() =>
        expect(result.current.catalogs.anomalies.isLoading).toBe(false)
      );
      expect(result.current.views).toHaveLength(count);
      expect(NAME_LOOKUPS.map((lookup) => lookup.mock.calls.length)).toEqual([
        1, 2, 1, 1, 1
      ]);
      expect(mocks.getCropHistory.mock.calls.map(([, kind]) => kind)).toEqual([
        CROP_HISTORY_KINDS.kept,
        CROP_HISTORY_KINDS.discarded
      ]);
      expect(mocks.getPlantSummariesByIds).toHaveBeenCalledWith(
        expect.arrayContaining([LOG_TOMATO_ID])
      );
    }
  );
});
