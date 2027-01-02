import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../src/shared/errors/ApiError';
import { buildWateringEntry } from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import { buildReminder } from '../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../fixtures/reminders/buildReminderPage';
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

describe('JournalPage in the split view', () => {
  it('titles the page and each panel', async () => {
    renderSplit();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Diario' })
    ).toBeInTheDocument();
    expect(
      within(logPanel()).getByRole('heading', {
        level: 2,
        name: 'Cuaderno de cultivo'
      })
    ).toBeInTheDocument();
    expect(
      within(agendaPanel()).getByRole('heading', { level: 2, name: 'Agenda' })
    ).toBeInTheDocument();
    await screen.findByText('Aún no has anotado ninguna labor.');
  });

  it('shows the cultivation log before the agenda and no tabs', async () => {
    renderSplit();
    const log = logPanel();
    const agenda = agendaPanel();

    expect(
      log.compareDocumentPosition(agenda) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    for (const panel of [log, agenda]) {
      expect(panel.tagName).toBe('SECTION');
      expect(panel).not.toHaveAttribute('role');
      expect(panel).not.toHaveAttribute('hidden');
    }
    expect(log).toHaveAttribute('id', 'journal-panel-log');
    expect(agenda).toHaveAttribute('id', 'journal-panel-agenda');
    await screen.findByText('Aún no has anotado ninguna labor.');
  });

  it('shows the intro, the action, the filters and the list of each panel', async () => {
    journalMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([buildWateringEntry()])
    );
    journalMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([buildReminder()])
    );

    renderSplit();

    const log = within(logPanel());
    const agenda = within(agendaPanel());
    expect(
      log.getByText('Apunta lo que haces en tu huerto y consúltalo después.')
    ).toBeInTheDocument();
    expect(
      agenda.getByText('Planifica y sigue el cuidado de tus cultivos.')
    ).toBeInTheDocument();
    expect(
      await log.findByRole('button', { name: 'Anotar labor' })
    ).toBeInTheDocument();
    expect(
      await agenda.findByRole('button', { name: 'Nuevo recordatorio' })
    ).toBeInTheDocument();
    expect(
      log.getByRole('region', { name: 'Filtros del cuaderno' })
    ).toBeInTheDocument();
    expect(
      agenda.getByRole('region', { name: 'Filtros de la agenda' })
    ).toBeInTheDocument();
    expect(await log.findAllByRole('article')).toHaveLength(1);
    expect(await agenda.findAllByRole('article')).toHaveLength(1);
  });

  it('shows the error of the reminders only in the agenda', async () => {
    journalMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([buildWateringEntry()])
    );
    journalMocks.getReminderPage.mockRejectedValue(
      new ApiError('Server error', 500)
    );

    renderSplit();

    expect(await within(agendaPanel()).findByRole('alert')).toBeInTheDocument();
    expect(await within(logPanel()).findAllByRole('article')).toHaveLength(1);
    expect(within(logPanel()).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the error of the entries only in the cultivation log', async () => {
    journalMocks.getCultivationLogPage.mockRejectedValue(
      new ApiError('Server error', 500)
    );
    journalMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([buildReminder()])
    );

    renderSplit();

    expect(await within(logPanel()).findByRole('alert')).toBeInTheDocument();
    expect(await within(agendaPanel()).findAllByRole('article')).toHaveLength(
      1
    );
    expect(within(agendaPanel()).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the empty state of each panel without beds and no action', async () => {
    journalMocks.getBedList.mockResolvedValue([]);

    renderSplit();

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
    await waitFor(() =>
      expect(
        within(logPanel()).queryByRole('button', { name: 'Anotar labor' })
      ).not.toBeInTheDocument()
    );
    expect(
      within(agendaPanel()).queryByRole('button', {
        name: 'Nuevo recordatorio'
      })
    ).not.toBeInTheDocument();
  });
});
