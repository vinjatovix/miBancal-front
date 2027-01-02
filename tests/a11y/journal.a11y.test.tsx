import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildHarvestEntry,
  buildWateringEntry,
  logEntryId
} from '../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../fixtures/cultivationLog/buildCultivationLogPage';
import { buildReminder, reminderId } from '../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../fixtures/reminders/buildReminderPage';
import { buildLocation } from '../fixtures/locations/buildLocation';
import { buildGardenBed } from '../fixtures/reminders/buildGardenBed';
import {
  agendaPanel,
  journalMocks,
  logPanel,
  renderJournalPage,
  setUpJournalPage,
  tearDownJournalPage
} from '../pages/journal/journalPageHarness';
import { expectNoAxeViolations } from '../test-utils/axe';

vi.mock('../../src/services/cultivationLog.service', () => ({
  getCultivationLogPage: vi.fn(),
  getCultivationLogEntry: vi.fn(),
  recordCultivationLogEntry: vi.fn(),
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn()
}));
vi.mock('../../src/services/reminders.service', () => ({
  getReminderPage: vi.fn(),
  getReminder: vi.fn(),
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn()
}));
vi.mock('../../src/services/beds.service', () => ({ getBedList: vi.fn() }));
vi.mock('../../src/services/locations.service', () => ({
  getAllLocations: vi.fn()
}));
vi.mock('../../src/services/cropHistory.service', () => ({
  getCropHistory: vi.fn()
}));
vi.mock('../../src/services/plants.service', () => ({
  getPlantSummariesByIds: vi.fn(),
  getPlantsByIds: vi.fn(),
  searchPlants: vi.fn()
}));
vi.mock('../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));
vi.mock('../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn(),
  getAnomalySummariesBySlugs: vi.fn()
}));

beforeEach(setUpJournalPage);
afterEach(tearDownJournalPage);

function serveEntriesAndReminders(): void {
  journalMocks.getCultivationLogPage.mockResolvedValue(
    buildCultivationLogPage([
      buildWateringEntry({ id: logEntryId(1), date: '2026-12-09' }),
      buildHarvestEntry({ id: logEntryId(2), date: '2026-12-08' })
    ])
  );
  journalMocks.getReminderPage.mockResolvedValue(
    buildReminderPage([
      buildReminder({ id: reminderId(1), scheduledDate: '2026-12-09' }),
      buildReminder({
        id: reminderId(2),
        scheduledDate: '2026-12-12',
        type: 'pruning'
      })
    ])
  );
}

describe('Journal accessibility (a11y)', () => {
  it.each(['split', 'tabs'] as const)(
    'has zero axe violations with entries and reminders in the %s view',
    async (layout) => {
      serveEntriesAndReminders();

      const { container } = renderJournalPage('/journal', { layout });

      expect(await within(logPanel()).findAllByRole('article')).toHaveLength(2);
      if (layout === 'split') {
        expect(
          await within(agendaPanel()).findAllByRole('article')
        ).toHaveLength(2);
      }
      expect(
        screen.getByRole('heading', { level: 1, name: 'Diario' })
      ).toBeInTheDocument();
      await expectNoAxeViolations(container);
    }
  );

  it('has zero axe violations on the agenda tab', async () => {
    serveEntriesAndReminders();

    const { container } = renderJournalPage('/journal?tab=agenda');

    expect(await within(agendaPanel()).findAllByRole('article')).toHaveLength(
      2
    );
    await expectNoAxeViolations(container);
  });

  it('has zero axe violations with the garden filter visible', async () => {
    journalMocks.getAllLocations.mockResolvedValue([
      buildLocation({ id: 'loc-1', permission: 'editor' })
    ]);
    journalMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === 'loc-1') return Promise.resolve([]);
      return Promise.resolve([
        buildGardenBed(),
        buildGardenBed({ id: 'other-bed' })
      ]);
    });

    const { container } = renderJournalPage();

    expect(
      await screen.findByRole('combobox', { name: 'Huertos' })
    ).toBeVisible();

    await expectNoAxeViolations(container);
  });
});
