import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildHarvestEntry,
  buildWateringEntry,
  LOG_BED_ID,
  logEntryId
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  agendaPanel,
  journalMocks,
  logPanel,
  renderJournalPage,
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

const PAGE_SCROLL = Object.getOwnPropertyDescriptor(window, 'scrollY');

beforeEach(setUpJournalPage);
afterEach(() => {
  if (PAGE_SCROLL) Object.defineProperty(window, 'scrollY', PAGE_SCROLL);
  tearDownJournalPage();
});

function tab(name: string): HTMLElement {
  return screen.getByRole('tab', { name });
}

function scrollPageTo(y: number): void {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
  window.dispatchEvent(new Event('scroll'));
}

describe('JournalPage with tabs', () => {
  it('opens the cultivation log tab without a tab in the address', async () => {
    renderJournalPage();

    expect(tab('Cuaderno')).toHaveAttribute('aria-selected', 'true');
    expect(logPanel()).toBeVisible();
    expect(
      screen.queryByRole('tabpanel', { name: 'Agenda' })
    ).not.toBeInTheDocument();
    await screen.findByText('Aún no has anotado ninguna labor.');
  });

  it('shows the agenda and keeps the cultivation log mounted and hidden', async () => {
    const { user, probe } = renderJournalPage(
      `/journal?bed=${LOG_BED_ID}&logType=harvest&agendaType=watering`
    );
    await within(logPanel()).findByText('Ninguna labor cumple estos filtros.');

    await user.click(tab('Agenda'));

    expect(agendaPanel()).toBeVisible();
    const hiddenLog = document.getElementById('journal-panel-log');
    expect(hiddenLog).toBeInTheDocument();
    expect(hiddenLog).toHaveAttribute('hidden');
    expect(
      screen.queryByRole('tabpanel', { name: 'Cuaderno' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Cuaderno de cultivo' })
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(probe.search).toBe(
        `?tab=agenda&bed=${LOG_BED_ID}&logType=harvest&agendaType=watering`
      )
    );
    expect(probe.navigationType).toBe('REPLACE');

    await user.click(tab('Cuaderno'));

    await waitFor(() =>
      expect(probe.search).toBe(
        `?tab=log&bed=${LOG_BED_ID}&logType=harvest&agendaType=watering`
      )
    );
    expect(logPanel()).toBeVisible();
  });

  it('keeps the loaded pages of the cultivation log without a new request', async () => {
    journalMocks.getCultivationLogPage
      .mockResolvedValueOnce(
        buildCultivationLogPage([buildWateringEntry()], 'cursor-2')
      )
      .mockResolvedValueOnce(
        buildCultivationLogPage([buildHarvestEntry({ id: logEntryId(2) })])
      );
    const { user } = renderJournalPage();
    await user.click(
      await within(logPanel()).findByRole('button', { name: 'Cargar más' })
    );
    await waitFor(() =>
      expect(within(logPanel()).getAllByRole('article')).toHaveLength(2)
    );
    const requests = journalMocks.getCultivationLogPage.mock.calls.length;

    await user.click(tab('Agenda'));
    await user.click(tab('Cuaderno'));

    expect(within(logPanel()).getAllByRole('article')).toHaveLength(2);
    expect(journalMocks.getCultivationLogPage).toHaveBeenCalledTimes(requests);
  });

  it('gives each tab back the scroll it had', async () => {
    const { user } = renderJournalPage();
    await within(logPanel()).findByText('Aún no has anotado ninguna labor.');
    scrollPageTo(400);

    await user.click(tab('Agenda'));
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0);
    scrollPageTo(120);

    await user.click(tab('Cuaderno'));
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 400);
  });

  it('opens the agenda tab of the address', async () => {
    renderJournalPage('/journal?tab=agenda');

    expect(tab('Agenda')).toHaveAttribute('aria-selected', 'true');
    expect(
      await within(agendaPanel()).findByText('No tienes tareas pendientes.')
    ).toBeInTheDocument();
  });

  it('shows both panels when the window widens and the tab of the address when it narrows', async () => {
    const { resize } = renderJournalPage('/journal?tab=agenda');
    await within(agendaPanel()).findByText('No tienes tareas pendientes.');

    resize('split');

    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Cuaderno de cultivo' })
    ).toBeVisible();
    expect(screen.getByRole('region', { name: 'Agenda' })).toBeVisible();

    resize('tabs');

    expect(tab('Agenda')).toHaveAttribute('aria-selected', 'true');
    expect(agendaPanel()).toBeVisible();
  });
});
