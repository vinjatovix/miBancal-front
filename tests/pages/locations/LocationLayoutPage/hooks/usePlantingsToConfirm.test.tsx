import { onlineManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCultivationLogMutations } from '../../../../../src/pages/cultivationLog/hooks/useCultivationLogMutations';
import type { SelectedCropDetails } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/selectedCropDetails';
import { usePlantingsToConfirm } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/usePlantingsToConfirm';
import {
  deleteCultivationLogEntry,
  getEveryCultivationLogPage
} from '../../../../../src/services/cultivationLog.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { cultivationLogKeys } from '../../../../../src/shared/reactQuery/cultivationLogKeys';
import type { CultivationLogPage } from '../../../../../src/types/CultivationLog/CultivationLogEntry';
import { LOG_TYPES } from '../../../../../src/types/CultivationLog/cultivationLogValues';
import {
  buildSeedlingPlantingEntry,
  logEntryId
} from '../../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  buildSavedSeedling,
  buildSelectedCropDetails
} from '../../../../fixtures/plantInstances/buildSelectedSeedlings';
import { createDeferred } from '../../../../test-utils/createDeferred';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import {
  createProvidersWrapper,
  TEST_USER_ID
} from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/cultivationLog.service', () => ({
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn(),
  getCultivationLogEntry: vi.fn(),
  getEveryCultivationLogPage: vi.fn(),
  recordCultivationLogEntry: vi.fn()
}));

const mockedGetPages = vi.mocked(getEveryCultivationLogPage);
const mockedDelete = vi.mocked(deleteCultivationLogEntry);

const TODAY = '2026-05-10';
const RANGE = { from: '2026-05-04', to: '2026-05-09' };
const QUERY_KEY = cultivationLogKeys.plantings(TEST_USER_ID, RANGE);
const ENTRY_ID = logEntryId(1);
const SELECTION = buildSelectedCropDetails([
  buildSavedSeedling({ id: 'crop-1', plantedAt: RANGE.from }),
  buildSavedSeedling({ id: 'crop-2', bedId: 'bed-b', plantedAt: RANGE.to })
]);

function pagesWith(...plantInstanceIds: string[]): CultivationLogPage[] {
  return [
    buildCultivationLogPage([
      buildSeedlingPlantingEntry({ id: ENTRY_ID, plantInstanceIds })
    ])
  ];
}

function renderPlantings(selection: SelectedCropDetails = SELECTION) {
  const queryClient = createTestQueryClient();
  const { result } = renderHook(
    () => ({
      plantings: usePlantingsToConfirm(selection, TODAY),
      log: useCultivationLogMutations()
    }),
    { wrapper: createProvidersWrapper(queryClient) }
  );
  return {
    queryClient,
    log: () => result.current.log,
    offeredIds: () => result.current.plantings.map(({ id }) => id)
  };
}

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(() => onlineManager.setOnline(true));

describe('usePlantingsToConfirm', () => {
  it('asks for nothing without seedlings to confirm', () => {
    const { offeredIds } = renderPlantings(
      buildSelectedCropDetails([
        buildSavedSeedling({ id: 'crop-1', plantedAt: '2026-05-11' })
      ])
    );

    expect(offeredIds()).toEqual([]);
    expect(mockedGetPages).not.toHaveBeenCalled();
  });

  it('asks once for the plantings between the first and the last day, in any bed', async () => {
    mockedGetPages.mockResolvedValue([buildCultivationLogPage([])]);
    const { offeredIds } = renderPlantings();

    await waitFor(() => expect(offeredIds()).toEqual(['crop-1', 'crop-2']));

    expect(mockedGetPages.mock.calls).toEqual([
      [{ type: LOG_TYPES.seedlingPlanting, ...RANGE, limit: 100 }]
    ]);
  });

  it('does not offer a transplanted seedling whose entry stays in another bed', async () => {
    mockedGetPages.mockResolvedValue([
      buildCultivationLogPage([
        buildSeedlingPlantingEntry({
          bedId: 'first-bed',
          plantInstanceIds: ['crop-1']
        })
      ])
    ]);
    const { offeredIds } = renderPlantings();

    await waitFor(() => expect(offeredIds()).toEqual(['crop-2']));
  });

  it('reads the entries of every page', async () => {
    mockedGetPages.mockResolvedValue([
      ...pagesWith('crop-9'),
      ...pagesWith('crop-2')
    ]);
    const { offeredIds } = renderPlantings();

    await waitFor(() => expect(offeredIds()).toEqual(['crop-1']));
  });

  it('offers nothing while the log is loading', async () => {
    const pages = createDeferred<CultivationLogPage[]>();
    mockedGetPages.mockReturnValue(pages.promise);
    const { offeredIds } = renderPlantings();
    await waitFor(() => expect(mockedGetPages).toHaveBeenCalledTimes(1));

    expect(offeredIds()).toEqual([]);

    await act(async () => pages.resolve([buildCultivationLogPage([])]));
    await waitFor(() => expect(offeredIds()).toEqual(['crop-1', 'crop-2']));
  });

  it('offers every candidate when the log cannot be read', async () => {
    mockedGetPages.mockRejectedValue(new ApiError('Server error', 500));
    const { offeredIds } = renderPlantings();

    await waitFor(() => expect(offeredIds()).toEqual(['crop-1', 'crop-2']));
  });

  it('keeps offering every candidate while an unreadable log is asked again', async () => {
    const reload = createDeferred<CultivationLogPage[]>();
    mockedGetPages.mockRejectedValueOnce(new ApiError('Server error', 500));
    mockedGetPages.mockReturnValue(reload.promise);
    const { offeredIds, log } = renderPlantings();
    await waitFor(() => expect(offeredIds()).toEqual(['crop-1', 'crop-2']));

    let refresh: Promise<unknown> = Promise.resolve();
    act(() => {
      refresh = log().refreshLists();
    });
    await waitFor(() => expect(mockedGetPages).toHaveBeenCalledTimes(2));

    expect(offeredIds()).toEqual(['crop-1', 'crop-2']);

    await act(async () => {
      reload.resolve(pagesWith('crop-1'));
      await refresh;
    });
    await waitFor(() => expect(offeredIds()).toEqual(['crop-2']));
  });

  it('offers every candidate without a connection', async () => {
    onlineManager.setOnline(false);
    const { offeredIds } = renderPlantings();

    await waitFor(() => expect(offeredIds()).toEqual(['crop-1', 'crop-2']));
    expect(mockedGetPages).not.toHaveBeenCalled();
  });

  it('keeps out the seedlings with a known entry when a reload fails', async () => {
    mockedGetPages.mockResolvedValueOnce(pagesWith('crop-1'));
    mockedGetPages.mockRejectedValue(new ApiError('Server error', 500));
    const { offeredIds, log, queryClient } = renderPlantings();
    await waitFor(() => expect(offeredIds()).toEqual(['crop-2']));

    await act(() => log().refreshLists());

    expect(queryClient.getQueryState(QUERY_KEY)?.status).toBe('error');
    expect(offeredIds()).toEqual(['crop-2']);
  });

  it('offers a seedling again as soon as its entry is deleted in the journal', async () => {
    const reload = createDeferred<CultivationLogPage[]>();
    mockedGetPages.mockResolvedValueOnce(pagesWith('crop-1'));
    mockedGetPages.mockReturnValue(reload.promise);
    mockedDelete.mockResolvedValue(undefined);
    const { offeredIds, log } = renderPlantings();
    await waitFor(() => expect(offeredIds()).toEqual(['crop-2']));

    let removal: Promise<unknown> = Promise.resolve();
    act(() => {
      removal = log().remove({
        id: ENTRY_ID,
        type: LOG_TYPES.seedlingPlanting
      });
    });

    await waitFor(() => expect(offeredIds()).toEqual(['crop-1', 'crop-2']));
    await act(async () => {
      reload.resolve([buildCultivationLogPage([])]);
      await removal;
    });
    expect(offeredIds()).toEqual(['crop-1', 'crop-2']);
  });
});
