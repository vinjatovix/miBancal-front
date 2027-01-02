import { screen, within } from '@testing-library/react';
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

describe('JournalPage empty states with a bed', () => {
  it('invites to record and to create in an empty bed', async () => {
    const { user } = renderSplit(`/journal?bed=${LOG_BED_ID}`);

    const log = within(logPanel());
    const agenda = within(agendaPanel());
    expect(
      await log.findByText('Ninguna labor en este bancal.')
    ).toBeInTheDocument();
    expect(
      await agenda.findByText('No hay recordatorios en este bancal.')
    ).toBeInTheDocument();
    expect(
      agenda.queryByText(
        'Usa la agenda para apuntar cuándo regar, abonar o podar.'
      )
    ).not.toBeInTheDocument();
    expect(log.getAllByRole('button', { name: 'Anotar labor' })).toHaveLength(
      2
    );
    const creates = agenda.getAllByRole('button', {
      name: 'Nuevo recordatorio'
    });
    expect(creates).toHaveLength(2);

    await user.click(creates[1]);

    expect(
      await screen.findByRole('dialog', { name: 'Nuevo recordatorio' })
    ).toBeInTheDocument();
  });

  it('shows the filtered empty state of each panel with its own filter', async () => {
    renderSplit(
      `/journal?bed=${LOG_BED_ID}&logType=harvest&agendaType=watering`
    );

    expect(
      await within(logPanel()).findByText('Ninguna labor cumple estos filtros.')
    ).toBeInTheDocument();
    expect(
      await within(agendaPanel()).findByText(
        'No hay recordatorios con estos filtros.'
      )
    ).toBeInTheDocument();
  });

  it('shows the empty state without beds even with a bed in the address', async () => {
    journalMocks.getBedList.mockResolvedValue([]);

    renderSplit(`/journal?bed=${LOG_BED_ID}`);

    expect(
      await within(logPanel()).findByText(
        'Para anotar labores necesitas un bancal.'
      )
    ).toBeInTheDocument();
    expect(
      await within(agendaPanel()).findByText(
        'Para crear recordatorios necesitas al menos un bancal.'
      )
    ).toBeInTheDocument();
  });
});
