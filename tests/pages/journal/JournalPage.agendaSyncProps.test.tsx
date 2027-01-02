import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildWateringEntry } from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  buildReminder,
  reminderId
} from '../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../fixtures/reminders/buildReminderPage';
import {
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

describe('JournalPage agenda synchronization props', () => {
  it('coordinates saved log entry with agenda panel polling', async () => {
    const user = userEvent.setup();
    const reminder = buildReminder({
      id: reminderId(1),
      status: 'pending',
      scheduledDate: '2026-12-09'
    });
    journalMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([reminder])
    );
    journalMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([])
    );
    journalMocks.recordCultivationLogEntry.mockImplementation((request) =>
      Promise.resolve(
        buildWateringEntry({
          id: request.id,
          date: request.date
        })
      )
    );

    renderJournalPage('/journal', { layout: 'split' });

    const panel = await logPanel();
    const recordButtons = await within(panel).findAllByRole('button', {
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
    const saveButton = within(dialog).getByRole('button', { name: /guardar/i });

    const initialReminderCalls = journalMocks.getReminderPage.mock.calls.length;

    await user.click(saveButton);

    await waitFor(() => {
      expect(journalMocks.recordCultivationLogEntry).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await waitFor(() => {
      expect(journalMocks.getReminderPage).toHaveBeenCalledTimes(
        initialReminderCalls + 1
      );
    });
  });

  it('keeps polling when multiple lists exist in cache until the visible list changes', async () => {
    const user = userEvent.setup();
    const reminder1 = buildReminder({
      id: reminderId(1),
      status: 'pending',
      scheduledDate: '2026-12-09'
    });
    const reminder2 = buildReminder({
      id: reminderId(2),
      status: 'completed',
      scheduledDate: '2026-12-08'
    });
    const updatedReminder1 = buildReminder({
      id: reminderId(1),
      status: 'completed',
      scheduledDate: '2026-12-09'
    });

    const pages = [
      buildReminderPage([reminder1]),
      buildReminderPage([reminder1]),
      buildReminderPage([updatedReminder1])
    ];
    journalMocks.getReminderPage.mockImplementation(() => {
      vi.setSystemTime(Date.now() + 1000);
      const next = pages.shift() ?? buildReminderPage([updatedReminder1]);
      return Promise.resolve(next);
    });

    journalMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([])
    );
    journalMocks.recordCultivationLogEntry.mockImplementation((request) =>
      Promise.resolve(
        buildWateringEntry({
          id: request.id,
          date: request.date
        })
      )
    );

    const { queryClient } = renderJournalPage('/journal', { layout: 'split' });

    queryClient.setQueryData(
      [
        'reminders',
        '00000000-0000-4000-8000-000000000001',
        'list',
        { status: 'all' }
      ],
      { pages: [buildReminderPage([reminder2])], pageParams: [1] }
    );

    const panel = await logPanel();
    const recordButtons = await within(panel).findAllByRole('button', {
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
    const saveButton = within(dialog).getByRole('button', { name: /guardar/i });

    await user.click(saveButton);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await waitFor(() => {
      expect(journalMocks.getReminderPage).toHaveBeenCalledTimes(3);
    });

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 3500));
    });
    expect(journalMocks.getReminderPage).toHaveBeenCalledTimes(3);
  });
});
