import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import JournalPage from '../../../src/pages/journal/JournalPage';
import JournalRedirect from '../../../src/pages/journal/JournalRedirect';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import { ToastProvider } from '../../../src/shared/toast/ToastContext';
import {
  LOG_BED_ID,
  LOG_CROP_ID
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { createTestQueryClient } from '../../test-utils/createTestQueryClient';
import { QueryClientProvider } from '@tanstack/react-query';
import {
  agendaPanel,
  logPanel,
  mockJournalWidth,
  setUpJournalPage,
  tearDownJournalPage
} from './journalPageHarness';

vi.mock('../../../src/services/cultivationLog.service', () => ({
  getCultivationLogPage: vi.fn(),
  getCultivationLogEntry: vi.fn(),
  recordCultivationLogEntry: vi.fn(),
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn()
}));
vi.mock('../../../src/services/reminders.service', () => ({
  getReminderPage: vi.fn(),
  getReminder: vi.fn(),
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn()
}));
vi.mock('../../../src/services/beds.service', () => ({ getBedList: vi.fn() }));
vi.mock('../../../src/services/locations.service', () => ({
  getAllLocations: vi.fn()
}));
vi.mock('../../../src/services/cropHistory.service', () => ({
  getCropHistory: vi.fn()
}));
vi.mock('../../../src/services/plants.service', () => ({
  getPlantSummariesByIds: vi.fn(),
  getPlantsByIds: vi.fn(),
  searchPlants: vi.fn()
}));
vi.mock('../../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));
vi.mock('../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn(),
  getAnomalySummariesBySlugs: vi.fn()
}));

beforeEach(setUpJournalPage);
afterEach(tearDownJournalPage);

function renderAt(entries: string[]) {
  mockJournalWidth('tabs');
  const router = createMemoryRouter(
    [
      { path: '/other', element: <Link to="/reminders">Agenda</Link> },
      { path: '/reminders', element: <JournalRedirect from="reminders" /> },
      {
        path: '/cultivation-log',
        element: <JournalRedirect from="cultivationLog" />
      },
      { path: '/journal', element: <JournalPage /> }
    ],
    { initialEntries: entries, initialIndex: entries.length - 1 }
  );
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
  return router;
}

function currentUrl(router: ReturnType<typeof renderAt>): string {
  const { pathname, search } = router.state.location;
  return `${pathname}${search}`;
}

describe('JournalRedirect', () => {
  it('opens the agenda from /reminders', async () => {
    const router = renderAt(['/reminders']);

    await waitFor(() => expect(currentUrl(router)).toBe('/journal?tab=agenda'));
    expect(
      await within(agendaPanel()).findByText('No tienes tareas pendientes.')
    ).toBeVisible();
  });

  it('translates the filters of /reminders', async () => {
    const router = renderAt(['/reminders?status=all&type=watering']);

    await waitFor(() =>
      expect(currentUrl(router)).toBe(
        '/journal?tab=agenda&agendaStatus=all&agendaType=watering'
      )
    );
  });

  it('translates the filters of /cultivation-log', async () => {
    const router = renderAt(['/cultivation-log?type=harvest']);

    await waitFor(() =>
      expect(currentUrl(router)).toBe('/journal?logType=harvest')
    );
    expect(
      within(logPanel()).getByRole('combobox', { name: 'Tipo de labor' })
    ).toHaveDisplayValue('Cosecha');
  });

  it.each([
    `/reminders?bed=${LOG_BED_ID}`,
    `/cultivation-log?bed=${LOG_BED_ID}&crop=${LOG_CROP_ID}`
  ])('shows the bed of %s in the header', async (entry) => {
    renderAt([entry]);

    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: 'Bancal' })
      ).toHaveDisplayValue('Bancal norte · Huerto Norte')
    );
  });

  it('leaves the old address out of the history', async () => {
    const router = renderAt(['/other', '/reminders']);
    await waitFor(() => expect(currentUrl(router)).toBe('/journal?tab=agenda'));

    await act(() => router.navigate(-1));

    await waitFor(() => expect(currentUrl(router)).toBe('/other'));
  });

  it('follows a link to /reminders into the journal', async () => {
    const router = renderAt(['/other']);
    const user = userEvent.setup();

    await user.click(screen.getByRole('link', { name: 'Agenda' }));

    await waitFor(() => expect(currentUrl(router)).toBe('/journal?tab=agenda'));
  });
});
