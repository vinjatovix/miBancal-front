import { vi } from 'vitest';

import type { JournalLayout } from '../../../src/pages/journal/utils/journalRegion';
import { getAnomalyCatalogSummaries } from '../../../src/services/anomalies.service';
import { getBedList } from '../../../src/services/beds.service';
import { getCropHistory } from '../../../src/services/cropHistory.service';
import {
  deleteCultivationLogEntry,
  getCultivationLogEntry,
  getCultivationLogPage,
  getLogDeletionPreview,
  recordCultivationLogEntry
} from '../../../src/services/cultivationLog.service';
import { getGardenInputCatalog } from '../../../src/services/gardenInputs.service';
import { getAllLocations } from '../../../src/services/locations.service';
import {
  getPlantSummariesByIds,
  searchPlants
} from '../../../src/services/plants.service';
import {
  clearStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import { buildAnomalySummary } from '../../fixtures/anomalies/buildAnomalySummary';
import { createTestJwt } from '../../fixtures/auth/authFixtures';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  buildLogBed,
  buildOtherLogBed,
  LOG_PLANTS
} from '../../fixtures/cultivationLog/buildLogGarden';
import { NETTLE } from '../../fixtures/cultivationLog/buildLogNames';
import {
  renderJournalPage,
  setUpAgendaServices
} from '../journal/journalPageHarness';

export const LOG_PAGE_TODAY = '2026-12-09';

export const logPageMocks = {
  getCultivationLogPage: vi.mocked(getCultivationLogPage),
  getCultivationLogEntry: vi.mocked(getCultivationLogEntry),
  recordCultivationLogEntry: vi.mocked(recordCultivationLogEntry),
  deleteCultivationLogEntry: vi.mocked(deleteCultivationLogEntry),
  getLogDeletionPreview: vi.mocked(getLogDeletionPreview),
  getBedList: vi.mocked(getBedList),
  getCropHistory: vi.mocked(getCropHistory),
  getPlantSummariesByIds: vi.mocked(getPlantSummariesByIds),
  searchPlants: vi.mocked(searchPlants),
  getGardenInputCatalog: vi.mocked(getGardenInputCatalog),
  getAnomalyCatalogSummaries: vi.mocked(getAnomalyCatalogSummaries),
  getAllLocations: vi.mocked(getAllLocations)
};

export function setUpCultivationLogPage(): void {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 10, 0, 0));
  clearStoredToken();
  sessionStorage.clear();
  setStoredToken(createTestJwt());
  logPageMocks.getAllLocations.mockResolvedValue([]);
  logPageMocks.getCultivationLogPage.mockResolvedValue(
    buildCultivationLogPage([])
  );
  logPageMocks.getLogDeletionPreview.mockResolvedValue({
    reopenableReminders: []
  });
  logPageMocks.getBedList.mockResolvedValue([
    buildLogBed(),
    buildOtherLogBed()
  ]);
  logPageMocks.getCropHistory.mockResolvedValue([]);
  logPageMocks.getPlantSummariesByIds.mockResolvedValue(LOG_PLANTS);
  logPageMocks.searchPlants.mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 5, totalPages: 0, totalItems: 0 }
  });
  logPageMocks.getGardenInputCatalog.mockResolvedValue([NETTLE]);
  logPageMocks.getAnomalyCatalogSummaries.mockResolvedValue([
    buildAnomalySummary()
  ]);
  setUpAgendaServices();
}

export function tearDownCultivationLogPage(): void {
  vi.useRealTimers();
  clearStoredToken();
}

export function renderCultivationLogPage(
  route = '/journal',
  layout: JournalLayout = 'tabs'
) {
  return renderJournalPage(route, { layout });
}
