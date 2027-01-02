import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  correctReminderCompletion,
  getReminderCompletion
} from '../../../src/services/reminderCompletion.service';
import {
  buildWateringEntry,
  logEntryId
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  buildCompletedReminder,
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
vi.mock('../../../src/services/reminderCompletion.service', () => ({
  completeReminder: vi.fn(),
  correctReminderCompletion: vi.fn(),
  getReminderCompletion: vi.fn(),
  undoReminderCompletion: vi.fn()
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

describe('JournalPage agenda refresh stability', () => {
  it('preserves focus and does not reset active element during agenda background refetches', async () => {
    const user = userEvent.setup();
    const reminder1 = buildReminder({
      id: reminderId(1),
      status: 'pending',
      scheduledDate: '2026-12-09'
    });
    const reminder2 = buildReminder({
      id: reminderId(2),
      status: 'pending',
      scheduledDate: '2026-12-09'
    });
    const nextReminder = buildReminder({
      id: reminderId(3),
      status: 'pending',
      scheduledDate: '2026-12-15'
    });

    journalMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([reminder1, reminder2])
    );
    journalMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([])
    );
    journalMocks.recordCultivationLogEntry.mockResolvedValue(
      buildWateringEntry({ id: logEntryId(99) })
    );

    renderJournalPage('/journal', { layout: 'split' });

    const aPanel = await agendaPanel();
    const dismissButtons = await within(aPanel).findAllByRole('button', {
      name: /descartar/i
    });
    await user.tab();
    dismissButtons[0].focus();
    expect(document.activeElement).toBe(dismissButtons[0]);

    journalMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([reminder1, reminder2, nextReminder])
    );

    const lPanel = await logPanel();
    const recordButtons = await within(lPanel).findAllByRole('button', {
      name: /anotar labor/i
    });
    await user.click(recordButtons[0]);

    const dialog = await screen.findByRole('dialog', { name: /anotar labor/i });
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: /bancal/i }),
      'Bancal norte · Huerto Norte'
    );
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: /labor/i }),
      'Riego'
    );
    await user.click(within(dialog).getByRole('button', { name: /guardar/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await waitFor(() => {
      expect(journalMocks.getReminderPage).toHaveBeenCalledTimes(2);
    });

    expect(document.activeElement).toBe(recordButtons[0]);
  });

  it('shows the corrected work in the log without reloading', async () => {
    const user = userEvent.setup();
    const reminder = buildCompletedReminder({ id: reminderId(1), version: 5 });
    const recorded = buildWateringEntry({ details: { amountLiters: 3 } });
    const corrected = buildWateringEntry({
      id: logEntryId(50),
      details: { amountLiters: 20 }
    });
    journalMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([reminder])
    );
    journalMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([recorded])
    );
    vi.mocked(getReminderCompletion).mockResolvedValue({
      undo: 'undoable',
      entries: [recorded]
    });
    vi.mocked(correctReminderCompletion).mockImplementation(() => {
      journalMocks.getCultivationLogPage.mockResolvedValue(
        buildCultivationLogPage([corrected])
      );
      return Promise.resolve({
        reminder: { ...reminder, version: 6 },
        entries: [corrected],
        nextReminders: []
      });
    });
    renderJournalPage('/journal?agendaStatus=completed', { layout: 'split' });
    expect(await within(logPanel()).findByText('3 l')).toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: /^Corregir / }));
    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Guardar cambios' })
    );

    expect(await within(logPanel()).findByText('20 l')).toBeInTheDocument();
    expect(within(logPanel()).queryByText('3 l')).not.toBeInTheDocument();
  });
});
