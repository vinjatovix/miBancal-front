import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import '../../../src/i18n/messages/reminders';
import RemindersPage from '../../../src/pages/reminders/RemindersPage';
import { getAnomalySummariesBySlugs } from '../../../src/services/anomalies.service';
import { getBedList } from '../../../src/services/beds.service';
import { getPlantsByIds } from '../../../src/services/plants.service';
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
import { buildPlantLayoutInfo } from '../../fixtures/plants/buildPlantLayoutInfo';
import {
  buildGardenBed,
  TOMATO_PLANT_ID
} from '../../fixtures/reminders/buildGardenBed';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import LocationProbe from './LocationProbe';
import type { RouterProbe } from './reminderHookHarness';

export const PAGE_TODAY = '2026-12-09';

export const pageMocks = {
  getReminderPage: vi.mocked(getReminderPage),
  getReminder: vi.mocked(getReminder),
  createReminder: vi.mocked(createReminder),
  updateReminder: vi.mocked(updateReminder),
  deleteReminder: vi.mocked(deleteReminder),
  getBedList: vi.mocked(getBedList),
  getPlantsByIds: vi.mocked(getPlantsByIds),
  getAnomalySummariesBySlugs: vi.mocked(getAnomalySummariesBySlugs)
};

export function setUpRemindersPage(): void {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 10, 0, 0));
  clearStoredToken();
  sessionStorage.clear();
  setStoredToken(createTestJwt());
  pageMocks.getBedList.mockResolvedValue([buildGardenBed()]);
  pageMocks.getPlantsByIds.mockResolvedValue(
    new Map([[TOMATO_PLANT_ID, buildPlantLayoutInfo({ id: TOMATO_PLANT_ID })]])
  );
  pageMocks.getAnomalySummariesBySlugs.mockResolvedValue([]);
}

export function tearDownRemindersPage(): void {
  vi.useRealTimers();
  clearStoredToken();
}

export function renderRemindersPage(route = '/reminders') {
  const probe: RouterProbe = { search: '', navigationType: undefined };
  const view = renderWithProviders(
    <>
      <RemindersPage />
      <LocationProbe
        onLocation={(search, navigationType) => {
          probe.search = search;
          probe.navigationType = navigationType;
        }}
      />
    </>,
    { route, path: '/reminders' }
  );
  return { ...view, probe, user: userEvent.setup() };
}
