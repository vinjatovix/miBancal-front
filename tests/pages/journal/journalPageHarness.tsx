import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import type { NavigationType, RouteObject } from 'react-router-dom';
import { vi } from 'vitest';

import '../../../src/i18n/messages/cultivationLog';
import '../../../src/i18n/messages/journal';
import '../../../src/i18n/messages/plantRelations';
import '../../../src/i18n/messages/reminders';
import JournalPage from '../../../src/pages/journal/JournalPage';
import type { JournalLayout } from '../../../src/pages/journal/utils/journalRegion';
import {
  getAnomalyCatalogSummaries,
  getAnomalySummariesBySlugs
} from '../../../src/services/anomalies.service';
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
  getPlantsByIds,
  getPlantSummariesByIds,
  searchPlants
} from '../../../src/services/plants.service';
import {
  createReminder,
  deleteReminder,
  getReminder,
  getReminderPage,
  updateReminder
} from '../../../src/services/reminders.service';
import {
  clearStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import { createTestJwt } from '../../fixtures/auth/authFixtures';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  buildLogBed,
  buildOtherLogBed,
  LOG_PLANTS
} from '../../fixtures/cultivationLog/buildLogGarden';
import { buildReminderPage } from '../../fixtures/reminders/buildReminderPage';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import LocationProbe from '../reminders/LocationProbe';

const SPLIT_QUERY = '(min-width: 768px)';

export const journalMocks = {
  getCultivationLogPage: vi.mocked(getCultivationLogPage),
  getCultivationLogEntry: vi.mocked(getCultivationLogEntry),
  recordCultivationLogEntry: vi.mocked(recordCultivationLogEntry),
  deleteCultivationLogEntry: vi.mocked(deleteCultivationLogEntry),
  getReminderPage: vi.mocked(getReminderPage),
  getReminder: vi.mocked(getReminder),
  createReminder: vi.mocked(createReminder),
  updateReminder: vi.mocked(updateReminder),
  deleteReminder: vi.mocked(deleteReminder),
  getBedList: vi.mocked(getBedList),
  getCropHistory: vi.mocked(getCropHistory),
  getPlantSummariesByIds: vi.mocked(getPlantSummariesByIds),
  getPlantsByIds: vi.mocked(getPlantsByIds),
  searchPlants: vi.mocked(searchPlants),
  getGardenInputCatalog: vi.mocked(getGardenInputCatalog),
  getAnomalyCatalogSummaries: vi.mocked(getAnomalyCatalogSummaries),
  getAnomalySummariesBySlugs: vi.mocked(getAnomalySummariesBySlugs),
  getAllLocations: vi.mocked(getAllLocations)
};

export function setUpAgendaServices(): void {
  journalMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));
  journalMocks.getPlantsByIds.mockResolvedValue(new Map());
  journalMocks.getAnomalySummariesBySlugs.mockResolvedValue([]);
}

export function setUpLogServices(): void {
  journalMocks.getAllLocations.mockResolvedValue([]);
  journalMocks.getCultivationLogPage.mockResolvedValue(
    buildCultivationLogPage([])
  );
  vi.mocked(getLogDeletionPreview).mockResolvedValue({
    reopenableReminders: []
  });
  journalMocks.getCropHistory.mockResolvedValue([]);
  journalMocks.getPlantSummariesByIds.mockResolvedValue(new Map());
  journalMocks.searchPlants.mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 5, totalPages: 0, totalItems: 0 }
  });
  journalMocks.getGardenInputCatalog.mockResolvedValue([]);
  journalMocks.getAnomalyCatalogSummaries.mockResolvedValue([]);
}

export function setUpJournalPage(): void {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 10, 0, 0));
  clearStoredToken();
  sessionStorage.clear();
  setStoredToken(createTestJwt());
  journalMocks.getBedList.mockResolvedValue([
    buildLogBed(),
    buildOtherLogBed()
  ]);
  setUpLogServices();
  setUpAgendaServices();
  journalMocks.getPlantSummariesByIds.mockResolvedValue(LOG_PLANTS);
}

export function tearDownJournalPage(): void {
  vi.useRealTimers();
  clearStoredToken();
}

export interface JournalRouterProbe {
  search: string;
  navigationType: NavigationType | undefined;
}

export interface JournalWidth {
  isSplit: boolean;
  readonly listeners: Set<() => void>;
}

export function mockJournalWidth(layout: JournalLayout): JournalWidth {
  const width: JournalWidth = {
    isSplit: layout === 'split',
    listeners: new Set()
  };
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    get matches() {
      if (query === SPLIT_QUERY) return width.isSplit;
      return query === '(pointer: fine)';
    },
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: (_type: string, listener: () => void) => {
      if (query === SPLIT_QUERY) width.listeners.add(listener);
    },
    removeEventListener: (_type: string, listener: () => void) => {
      width.listeners.delete(listener);
    },
    dispatchEvent: vi.fn()
  }));
  return width;
}

export interface RenderJournalOptions {
  readonly layout?: JournalLayout;
  readonly exits?: readonly RouteObject[];
}

export function renderJournalPage(
  route = '/journal',
  { layout = 'tabs', exits }: RenderJournalOptions = {}
) {
  const width = mockJournalWidth(layout);
  const probe: JournalRouterProbe = { search: '', navigationType: undefined };
  const view = renderWithProviders(
    <>
      <main>
        <JournalPage />
      </main>
      <LocationProbe
        onLocation={(search, navigationType) => {
          probe.search = search;
          probe.navigationType = navigationType;
        }}
      />
    </>,
    { route, path: '/journal', exits }
  );
  const resize = (next: JournalLayout) => {
    act(() => {
      width.isSplit = next === 'split';
      width.listeners.forEach((listener) => listener());
    });
  };
  return { ...view, probe, resize, user: userEvent.setup() };
}

function isTabbed(): boolean {
  return screen.queryByRole('tablist', { name: 'Paneles del diario' }) !== null;
}

export function logPanel(): HTMLElement {
  return isTabbed()
    ? screen.getByRole('tabpanel', { name: 'Cuaderno' })
    : screen.getByRole('region', { name: 'Cuaderno de cultivo' });
}

export function agendaPanel(): HTMLElement {
  return isTabbed()
    ? screen.getByRole('tabpanel', { name: 'Agenda' })
    : screen.getByRole('region', { name: 'Agenda' });
}
