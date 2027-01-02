import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LOG_BED_ID } from '../../fixtures/cultivationLog/buildCultivationLogEntry';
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

beforeEach(setUpJournalPage);
afterEach(tearDownJournalPage);

function renderSplit(route = '/journal') {
  return renderJournalPage(route, { layout: 'split' });
}

function field(panel: HTMLElement, name: string): HTMLElement {
  return within(panel).getByRole('combobox', { name });
}

describe('JournalPage address', () => {
  it('filters the agenda without touching the cultivation log', async () => {
    const { user, probe } = renderSplit();
    await within(logPanel()).findByText('Aún no has anotado ninguna labor.');
    const logRequests = journalMocks.getCultivationLogPage.mock.calls.length;

    await user.selectOptions(field(agendaPanel(), 'Tipo de tarea'), 'Riego');

    await waitFor(() => expect(probe.search).toBe('?agendaType=watering'));
    expect(field(logPanel(), 'Tipo de labor')).toHaveDisplayValue('Todas');
    expect(journalMocks.getCultivationLogPage).toHaveBeenCalledTimes(
      logRequests
    );
  });

  it('clears only the filters of the cultivation log', async () => {
    const { user, probe } = renderSplit(
      `/journal?bed=${LOG_BED_ID}&logType=harvest&agendaStatus=all&agendaType=watering`
    );
    await within(logPanel()).findByText('Ninguna labor cumple estos filtros.');

    await user.click(
      within(
        within(logPanel()).getByRole('region', {
          name: 'Filtros del cuaderno'
        })
      ).getByRole('button', { name: 'Quitar filtros' })
    );

    await waitFor(() =>
      expect(probe.search).toBe(
        `?bed=${LOG_BED_ID}&agendaStatus=all&agendaType=watering`
      )
    );
  });

  it('shows the same filters in both panels from the address', async () => {
    renderSplit(
      `/journal?bed=${LOG_BED_ID}&logType=harvest&agendaStatus=all&agendaType=watering`
    );

    await within(logPanel()).findByText('Ninguna labor cumple estos filtros.');
    expect(screen.getByRole('combobox', { name: 'Bancal' })).toHaveDisplayValue(
      'Bancal norte · Huerto Norte'
    );
    expect(field(logPanel(), 'Tipo de labor')).toHaveDisplayValue('Cosecha');
    expect(field(agendaPanel(), 'Estado')).toHaveValue('all');
    expect(field(agendaPanel(), 'Tipo de tarea')).toHaveValue('watering');
  });

  it('drops an invalid agenda value and keeps the cultivation log filter', async () => {
    const { probe } = renderSplit('/journal?agendaType=xxx&logType=harvest');

    await waitFor(() => expect(probe.search).toBe('?logType=harvest'));
    expect(probe.navigationType).toBe('REPLACE');
    expect(field(logPanel(), 'Tipo de labor')).toHaveDisplayValue('Cosecha');
    await waitFor(() =>
      expect(journalMocks.getCultivationLogPage.mock.lastCall?.[0]).toEqual({
        type: 'harvest',
        cursor: undefined
      })
    );
  });

  it('drops an unknown key', async () => {
    const { probe } = renderSplit('/journal?foo=1&agendaStatus=all');

    await waitFor(() => expect(probe.search).toBe('?agendaStatus=all'));
    expect(probe.navigationType).toBe('REPLACE');
  });

  it('keeps the tab when a filter changes', async () => {
    const { user, probe } = renderJournalPage('/journal?tab=agenda');
    await within(agendaPanel()).findByText('No tienes tareas pendientes.');

    await user.selectOptions(field(agendaPanel(), 'Tipo de tarea'), 'Riego');

    await waitFor(() =>
      expect(probe.search).toBe('?tab=agenda&agendaType=watering')
    );
  });

  it('filters the cultivation log by date range and sends from and to to service', async () => {
    const { probe } = renderSplit(
      '/journal?logFrom=2026-12-01&logTo=2026-12-15'
    );

    await within(logPanel()).findByText('Ninguna labor cumple estos filtros.');
    expect(probe.search).toBe('?logFrom=2026-12-01&logTo=2026-12-15');
    await waitFor(() =>
      expect(journalMocks.getCultivationLogPage.mock.lastCall?.[0]).toEqual({
        from: '2026-12-01',
        to: '2026-12-15',
        cursor: undefined
      })
    );
  });

  it('drops reversed cultivation log dates and normalizes url', async () => {
    const { probe } = renderSplit(
      '/journal?logFrom=2026-12-20&logTo=2026-12-05'
    );

    await waitFor(() => expect(probe.search).toBe(''));
    expect(probe.navigationType).toBe('REPLACE');
  });
});
