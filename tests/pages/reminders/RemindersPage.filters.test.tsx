import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Reminder } from '../../../src/types/Reminder/Reminder';
import {
  buildReminder,
  REMINDER_BED_ID,
  reminderId
} from '../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../fixtures/reminders/buildReminderPage';
import {
  pageMocks,
  renderRemindersPage,
  setUpRemindersPage,
  tearDownRemindersPage
} from './remindersPageHarness';

vi.mock('../../../src/services/reminders.service', () => ({
  getReminderPage: vi.fn(),
  getReminder: vi.fn(),
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn()
}));
vi.mock('../../../src/services/beds.service', () => ({ getBedList: vi.fn() }));
vi.mock('../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn()
}));
vi.mock('../../../src/services/anomalies.service', () => ({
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
  it('writes type and bed to the URL and restores them from it', async () => {
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));
    const { user, probe, unmount } = renderRemindersPage();
    await screen.findByText('No tienes tareas pendientes.');

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Tipo de tarea' }),
      'Riego'
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      'Bancal Sur · Huerto Norte'
    );

    await waitFor(() =>
      expect(probe.search).toBe(`?type=watering&bed=${REMINDER_BED_ID}`)
    );
    unmount();
    pageMocks.getReminderPage.mockClear();

    renderRemindersPage(`/reminders${probe.search}`);

    await waitFor(() =>
      expect(pageMocks.getReminderPage).toHaveBeenCalledWith({
        status: 'pending',
        type: 'watering',
        bedId: REMINDER_BED_ID,
        page: 1,
        limit: 50
      })
    );
    expect(screen.getByRole('combobox', { name: 'Tipo de tarea' })).toHaveValue(
      'watering'
    );
    expect(screen.getByRole('combobox', { name: 'Bancal' })).toHaveValue(
      REMINDER_BED_ID
    );
  });

  it('does not request a reversed date range', async () => {
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));
    const { user } = renderRemindersPage('/reminders?to=2026-12-05');
    await screen.findByText('No hay recordatorios con estos filtros.');
    const calls = pageMocks.getReminderPage.mock.calls.length;

    await user.type(screen.getByLabelText('Desde'), '2026-12-20');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'La fecha de inicio debe ser anterior o igual a la de fin.'
    );
    expect(pageMocks.getReminderPage).toHaveBeenCalledTimes(calls);
  });

  it('cleans invalid parameters from the URL', async () => {
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));

    const { probe } = renderRemindersPage(
      '/reminders?status=archived&bed=no-es-uuid'
    );

    await waitFor(() => expect(probe.search).toBe(''));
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
