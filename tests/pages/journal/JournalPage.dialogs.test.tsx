import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildWateringEntry,
  LOG_BED_ID,
  logEntryId
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  buildReminder,
  reminderId
} from '../../fixtures/reminders/buildReminder';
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

async function openButton(panel: HTMLElement, name: string) {
  const buttons = await within(panel).findAllByRole('button', { name });
  return buttons[0];
}

describe('JournalPage dialogs', () => {
  it('opens each form from its panel and gives the focus back on Escape', async () => {
    const { user } = renderSplit();
    const record = await openButton(logPanel(), 'Anotar labor');

    await user.click(record);
    const logDialog = await screen.findByRole('dialog', {
      name: 'Anotar labor'
    });
    expect(logDialog).toHaveAttribute('aria-modal', 'true');
    expect(logPanel()).not.toContainElement(logDialog);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(record).toHaveFocus());

    const create = await openButton(agendaPanel(), 'Nuevo recordatorio');
    await user.click(create);
    const agendaDialog = await screen.findByRole('dialog', {
      name: 'Nuevo recordatorio'
    });
    expect(agendaPanel()).not.toContainElement(agendaDialog);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(create).toHaveFocus());
  });

  it('focuses the title of the cultivation log after deleting an entry', async () => {
    const entry = buildWateringEntry({ id: logEntryId(1), date: '2026-07-10' });
    journalMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([entry])
    );
    journalMocks.deleteCultivationLogEntry.mockImplementation(() => {
      journalMocks.getCultivationLogPage.mockResolvedValue(
        buildCultivationLogPage([])
      );
      return Promise.resolve();
    });
    const { user } = renderSplit();

    await user.click(
      await within(logPanel()).findByRole('button', {
        name: 'Borrar riego del 10 de julio en Bancal norte'
      })
    );
    const dialog = screen.getByRole('alertdialog', {
      name: '¿Borrar esta labor?'
    });
    const confirm = within(dialog).getByRole('button', { name: 'Borrar' });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);

    expect(await screen.findByText('Labor borrada.')).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 2, name: 'Cuaderno de cultivo' })
      ).toHaveFocus()
    );
  });

  it('focuses the title of the agenda after deleting a reminder', async () => {
    journalMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([
        buildReminder({
          id: reminderId(1),
          scheduledDate: '2026-12-09',
          type: 'watering'
        })
      ])
    );
    journalMocks.deleteReminder.mockResolvedValueOnce(undefined);
    const { user } = renderSplit();

    await user.click(
      await within(agendaPanel()).findByRole('button', {
        name: 'Borrar riego del 9 de diciembre'
      })
    );
    const dialog = screen.getByRole('alertdialog', {
      name: '¿Borrar este recordatorio?'
    });
    journalMocks.getReminderPage.mockResolvedValueOnce(buildReminderPage([]));
    await user.click(within(dialog).getByRole('button', { name: 'Borrar' }));

    expect(
      await screen.findByText('Recordatorio borrado.')
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 2, name: 'Agenda' })
      ).toHaveFocus()
    );
  });

  it('records an entry, refreshes reminders and preserves scroll', async () => {
    journalMocks.recordCultivationLogEntry.mockImplementation((request) =>
      Promise.resolve(buildWateringEntry({ id: request.id }))
    );
    const { user } = renderSplit();
    await within(agendaPanel()).findByText('No tienes tareas pendientes.');
    const reminderRequests = journalMocks.getReminderPage.mock.calls.length;

    await user.click(await openButton(logPanel(), 'Anotar labor'));
    const dialog = await screen.findByRole('dialog', { name: 'Anotar labor' });
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Bancal' }),
      'Bancal norte · Huerto Norte'
    );
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Labor' }),
      'Riego'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Labor anotada.')).toBeInTheDocument();
    await waitFor(() =>
      expect(journalMocks.getReminderPage).toHaveBeenCalledTimes(
        reminderRequests + 1
      )
    );
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('opens both forms without the chosen bed', async () => {
    const { user } = renderSplit(`/journal?bed=${LOG_BED_ID}`);

    await user.click(await openButton(logPanel(), 'Anotar labor'));
    const logDialog = await screen.findByRole('dialog', {
      name: 'Anotar labor'
    });
    expect(
      within(logDialog).getByRole('combobox', { name: 'Bancal' })
    ).toHaveValue('');
    await user.keyboard('{Escape}');

    await user.click(await openButton(agendaPanel(), 'Nuevo recordatorio'));
    const agendaDialog = await screen.findByRole('dialog', {
      name: 'Nuevo recordatorio'
    });
    expect(
      within(agendaDialog).getByRole('combobox', { name: 'Bancal' })
    ).toHaveValue('');
  });

  it('keeps an open form and its notes when the window narrows', async () => {
    const { user, resize } = renderSplit();

    await user.click(await openButton(agendaPanel(), 'Nuevo recordatorio'));
    const dialog = await screen.findByRole('dialog', {
      name: 'Nuevo recordatorio'
    });
    await user.type(
      within(dialog).getByLabelText('Notas (opcional)'),
      'Regar al atardecer'
    );

    resize('tabs');

    expect(screen.getByRole('tab', { name: 'Cuaderno' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    const stillOpen = screen.getByRole('dialog', {
      name: 'Nuevo recordatorio'
    });
    expect(stillOpen).toBeVisible();
    expect(within(stillOpen).getByLabelText('Notas (opcional)')).toHaveValue(
      'Regar al atardecer'
    );
  });
});
