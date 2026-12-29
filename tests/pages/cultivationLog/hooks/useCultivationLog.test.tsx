import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useCultivationLog } from '../../../../src/pages/cultivationLog/hooks/useCultivationLog';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import { getAnomalyCatalogSummaries } from '../../../../src/services/anomalies.service';
import { getBedList } from '../../../../src/services/beds.service';
import { getCropHistory } from '../../../../src/services/cropHistory.service';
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
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  buildLogBed,
  LOG_PLANTS
} from '../../../fixtures/cultivationLog/buildLogGarden';
import { NETTLE } from '../../../fixtures/cultivationLog/buildLogNames';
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

function entriesNamingTheSameThings(count: number): CultivationLogEntry[] {
  const kinds = [
    buildHarvestEntry,
    buildBedHarvestEntry,
    buildFertilizationEntry,
    buildRecoveryEntry,
    buildWateringEntry
  ];
  return Array.from({ length: count }, (_, index) =>
    kinds[index % kinds.length]({ id: logEntryId(index + 1) })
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

describe('useCultivationLog', () => {
  it('loads the entries grouped by day', async () => {
    mocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([
        buildWateringEntry({ id: logEntryId(1), date: '2026-12-09' }),
        buildHarvestEntry({ id: logEntryId(2), date: '2026-12-08' })
      ])
    );

    const { result } = renderLog();

    expect(result.current.query.isPending).toBe(true);
    await waitFor(() => expect(result.current.groups).toHaveLength(2));
    expect(result.current.views.map((view) => view.type)).toEqual([
      'watering',
      'harvest'
    ]);
    expect(mocks.getCultivationLogPage).toHaveBeenCalledWith({
      cursor: undefined
    });
  });

  it('does not ask for the list without filters', async () => {
    const { wrapper } = createLogHookHarness();
    const { result } = renderHook(() => useCultivationLog(undefined), {
      wrapper
    });

    await waitFor(() =>
      expect(result.current.garden.status).toBe(LOG_GARDEN_STATUSES.success)
    );
    expect(mocks.getCultivationLogPage).not.toHaveBeenCalled();
    expect(result.current.views).toEqual([]);
  });

  it('exposes the error of the list', async () => {
    mocks.getCultivationLogPage.mockRejectedValue(new Error('boom'));

    const { result } = renderLog();

    await waitFor(() => expect(result.current.query.isError).toBe(true));
    expect(result.current.views).toEqual([]);
  });

  it('asks for the next page with its cursor and stops without one', async () => {
    mocks.getCultivationLogPage
      .mockResolvedValueOnce(
        buildCultivationLogPage(
          [buildWateringEntry({ id: logEntryId(1) })],
          'cursor-2'
        )
      )
      .mockResolvedValueOnce(
        buildCultivationLogPage([buildHarvestEntry({ id: logEntryId(2) })])
      );

    const { result } = renderLog();

    await waitFor(() => expect(result.current.query.hasNextPage).toBe(true));
    await result.current.query.fetchNextPage();

    await waitFor(() => expect(result.current.views).toHaveLength(2));
    expect(mocks.getCultivationLogPage).toHaveBeenLastCalledWith({
      cursor: 'cursor-2'
    });
    expect(result.current.query.hasNextPage).toBe(false);
  });

  it('keeps the loaded entries when the next page fails', async () => {
    mocks.getCultivationLogPage
      .mockResolvedValueOnce(
        buildCultivationLogPage(
          [buildWateringEntry({ id: logEntryId(1) })],
          'cursor-2'
        )
      )
      .mockRejectedValueOnce(new Error('boom'));

    const { result } = renderLog();

    await waitFor(() => expect(result.current.query.hasNextPage).toBe(true));
    expect(result.current.query.isFetchNextPageError).toBe(false);
    await result.current.query.fetchNextPage();

    await waitFor(() =>
      expect(result.current.query.isFetchNextPageError).toBe(true)
    );
    expect(result.current.views).toHaveLength(1);
  });

  it.each([5, 25])('asks for the same names with %i entries', async (count) => {
    mocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage(entriesNamingTheSameThings(count))
    );

    const { result } = renderLog();

    await waitFor(() => expect(result.current.views).toHaveLength(count));
    await waitFor(() =>
      expect(result.current.garden.arePlantsLoading).toBe(false)
    );
    await waitFor(() =>
      expect(result.current.catalogs.anomalies.isLoading).toBe(false)
    );
    expect(NAME_LOOKUPS.map((lookup) => lookup.mock.calls.length)).toEqual([
      1, 1, 1, 1, 1
    ]);
  });

  it('discards previous cursor and requests first page without cursor when date filters change', async () => {
    mocks.getCultivationLogPage
      .mockResolvedValueOnce(
        buildCultivationLogPage(
          [buildWateringEntry({ id: logEntryId(1) })],
          'cursor-old'
        )
      )
      .mockResolvedValueOnce(
        buildCultivationLogPage([buildHarvestEntry({ id: logEntryId(2) })])
      );

    const { wrapper } = createLogHookHarness();
    const { result, rerender } = renderHook(
      (props) => useCultivationLog(props),
      {
        wrapper,
        initialProps: { from: '2026-12-01', to: '2026-12-05' }
      }
    );

    await waitFor(() => expect(result.current.views).toHaveLength(1));
    expect(mocks.getCultivationLogPage).toHaveBeenCalledWith({
      from: '2026-12-01',
      to: '2026-12-05',
      cursor: undefined
    });

    rerender({ from: '2026-12-06', to: '2026-12-10' });

    await waitFor(() => expect(result.current.views).toHaveLength(1));
    expect(mocks.getCultivationLogPage).toHaveBeenLastCalledWith({
      from: '2026-12-06',
      to: '2026-12-10',
      cursor: undefined
    });
  });
});
