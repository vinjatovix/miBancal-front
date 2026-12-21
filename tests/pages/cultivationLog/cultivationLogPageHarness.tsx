import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import '../../../src/i18n/messages/cultivationLog';
import '../../../src/i18n/messages/plantRelations';
import CultivationLogPage from '../../../src/pages/cultivationLog/CultivationLogPage';
import { getAnomalyCatalogSummaries } from '../../../src/services/anomalies.service';
import { getBedList } from '../../../src/services/beds.service';
import { getCropHistory } from '../../../src/services/cropHistory.service';
import {
  deleteCultivationLogEntry,
  getCultivationLogEntry,
  getCultivationLogPage,
  recordCultivationLogEntry
} from '../../../src/services/cultivationLog.service';
import { getGardenInputCatalog } from '../../../src/services/gardenInputs.service';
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
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import LocationProbe from '../reminders/LocationProbe';

export const LOG_PAGE_TODAY = '2026-12-09';

export const logPageMocks = {
  getCultivationLogPage: vi.mocked(getCultivationLogPage),
  getCultivationLogEntry: vi.mocked(getCultivationLogEntry),
  recordCultivationLogEntry: vi.mocked(recordCultivationLogEntry),
  deleteCultivationLogEntry: vi.mocked(deleteCultivationLogEntry),
  getBedList: vi.mocked(getBedList),
  getCropHistory: vi.mocked(getCropHistory),
  getPlantSummariesByIds: vi.mocked(getPlantSummariesByIds),
  searchPlants: vi.mocked(searchPlants),
  getGardenInputCatalog: vi.mocked(getGardenInputCatalog),
  getAnomalyCatalogSummaries: vi.mocked(getAnomalyCatalogSummaries)
};

export interface LogRouterProbe {
  search: string;
}

export function setUpCultivationLogPage(): void {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 10, 0, 0));
  clearStoredToken();
  sessionStorage.clear();
  setStoredToken(createTestJwt());
  logPageMocks.getCultivationLogPage.mockResolvedValue(
    buildCultivationLogPage([])
  );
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
}

export function tearDownCultivationLogPage(): void {
  vi.useRealTimers();
  clearStoredToken();
}

export function renderCultivationLogPage(route = '/cultivation-log') {
  const probe: LogRouterProbe = { search: '' };
  const view = renderWithProviders(
    <>
      <CultivationLogPage />
      <LocationProbe
        onLocation={(search) => {
          probe.search = search;
        }}
      />
    </>,
    { route, path: '/cultivation-log' }
  );
  return { ...view, probe, user: userEvent.setup() };
}
