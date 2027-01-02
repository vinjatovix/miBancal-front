import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Reminder } from '../../../src/types/Reminder/Reminder';
import {
  buildReminder,
  reminderId
} from '../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../fixtures/reminders/buildReminderPage';
import { agendaPanel } from '../journal/journalPageHarness';
import {
  pageMocks,
  renderRemindersPage,
  setUpRemindersPage,
  tearDownRemindersPage
} from './remindersPageHarness';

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

beforeEach(setUpRemindersPage);
afterEach(tearDownRemindersPage);

function reminders(from: number, count: number): Reminder[] {
  return Array.from({ length: count }, (_, index) =>
    buildReminder({ id: reminderId(from + index) })
  );
}

function mockPages(total: number): void {
  const totalPages = Math.max(1, Math.ceil(total / 50));
  for (let page = 1; page <= totalPages; page += 1) {
    const count = Math.min(50, total - (page - 1) * 50);
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage(reminders((page - 1) * 50 + 1, count), {
        page,
        totalPages,
        totalItems: total
      })
    );
  }
}

function loadMoreButton(): HTMLElement | null {
  return (
    screen.queryByText('Cargar más recordatorios')?.closest('button') ?? null
  );
}

describe('RemindersPage filters and pages', () => {
  it('writes the type to the URL and restores it from it', async () => {
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));
    const { user, probe, unmount } = renderRemindersPage();
    await screen.findByText('No tienes tareas pendientes.');

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Tipo de tarea' }),
      'Riego'
    );

    await waitFor(() =>
      expect(probe.search).toBe('?tab=agenda&agendaType=watering')
    );
    unmount();
    pageMocks.getReminderPage.mockClear();

    renderRemindersPage(`/journal${probe.search}`);

    await waitFor(() =>
      expect(pageMocks.getReminderPage).toHaveBeenCalledWith({
        status: 'pending',
        type: 'watering',
        page: 1,
        limit: 50
      })
    );
    expect(
      within(agendaPanel()).getByRole('combobox', { name: 'Tipo de tarea' })
    ).toHaveValue('watering');
  });

  it('does not request a reversed date range', async () => {
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));
    const { user } = renderRemindersPage(
      '/journal?tab=agenda&agendaTo=2026-12-05'
    );
    await screen.findByText('No hay recordatorios con estos filtros.');
    const calls = pageMocks.getReminderPage.mock.calls.length;
    const agendaFilters = screen.getByRole('region', {
      name: 'Filtros de la agenda'
    });

    await user.type(
      within(agendaFilters).getByLabelText('Desde'),
      '2026-12-20'
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La fecha de inicio debe ser anterior o igual a la de fin.'
    );
    expect(pageMocks.getReminderPage).toHaveBeenCalledTimes(calls);
  });

  it('cleans invalid parameters from the URL', async () => {
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));

    const { probe } = renderRemindersPage(
      '/journal?tab=agenda&agendaStatus=archived&bed=no-es-uuid'
    );

    await waitFor(() => expect(probe.search).toBe('?tab=agenda'));
    expect(probe.navigationType).toBe('REPLACE');
  });

  it('appends the next page without duplicates and focuses the first new reminder', async () => {
    pageMocks.getReminderPage
      .mockResolvedValueOnce(
        buildReminderPage(reminders(1, 2), {
          page: 1,
          totalPages: 2,
          totalItems: 3
        })
      )
      .mockResolvedValueOnce(
        buildReminderPage(
          [buildReminder({ id: reminderId(2) }), ...reminders(3, 1)],
          {
            page: 2,
            totalPages: 2,
            totalItems: 3
          }
        )
      );
    const { user } = renderRemindersPage();
    await screen.findAllByRole('article');

    await user.click(
      screen.getByRole('button', { name: 'Cargar más recordatorios' })
    );

    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(3));
    await waitFor(() =>
      expect(document.activeElement).toHaveAttribute(
        'id',
        `reminder-${reminderId(3)}`
      )
    );
    expect(
      screen.getByText('Se han añadido 1 recordatorios.')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cargar más recordatorios' })
    ).not.toBeInTheDocument();
  });

  it.each([1, 120])(
    'reads the garden once with %i reminders',
    async (total) => {
      mockPages(total);
      const { user } = renderRemindersPage();
      await screen.findAllByRole('article');

      let loadMore = loadMoreButton();
      while (loadMore) {
        const added = Math.min(
          50,
          total - screen.getAllByRole('article').length
        );
        await user.click(loadMore);
        await screen.findByText(`Se han añadido ${added} recordatorios.`);
        loadMore = loadMoreButton();
      }

      expect(screen.getAllByRole('article')).toHaveLength(total);
      expect(pageMocks.getBedList).toHaveBeenCalledTimes(1);
      expect(pageMocks.getPlantsByIds).toHaveBeenCalledTimes(1);
    },
    15_000
  );
});
