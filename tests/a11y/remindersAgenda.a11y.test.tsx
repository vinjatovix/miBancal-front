import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';

import { buildAnomalySummary } from '../fixtures/anomalies/buildAnomalySummary';
import {
  buildCropReminder,
  buildReminder,
  reminderId
} from '../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../fixtures/reminders/buildReminderPage';
import { buildSystemReminder } from '../fixtures/reminders/buildSystemReminder';
import {
  pageMocks,
  renderRemindersPage,
  setUpRemindersPage,
  tearDownRemindersPage
} from '../pages/reminders/remindersPageHarness';
import { expectNoAxeViolations } from '../test-utils/axe';

vi.mock('../../src/services/cultivationLog.service', () => ({
  getCultivationLogPage: vi.fn(),
  getCultivationLogEntry: vi.fn(),
  recordCultivationLogEntry: vi.fn(),
  deleteCultivationLogEntry: vi.fn()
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

beforeEach(setUpRemindersPage);
afterEach(tearDownRemindersPage);

describe('Reminders Agenda Accessibility (a11y)', () => {
  it('has zero axe violations on agenda with groups, user and system reminders', async () => {
    const overdueReminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-08',
      type: 'watering'
    });
    const todayReminder = buildCropReminder({
      id: reminderId(2),
      scheduledDate: '2026-12-09',
      type: 'fertilization'
    });
    const systemReminder = buildSystemReminder('weatherRisk', {
      overrides: {
        id: reminderId(3),
        scheduledDate: '2026-12-10',
        anomalySlug: 'mildiu'
      }
    });

    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([overdueReminder, todayReminder, systemReminder])
    );
    pageMocks.getAnomalySummariesBySlugs.mockResolvedValueOnce([
      buildAnomalySummary({ slug: 'mildiu', name: 'Mildiu de la patata' })
    ]);

    const { container } = renderRemindersPage();

    await screen.findByRole('article', { name: 'Riego' });
    expect(screen.getAllByRole('article')).toHaveLength(3);

    await expectNoAxeViolations(container);
  });

  it('has zero axe violations when filters are expanded on mobile', async () => {
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([buildReminder()])
    );

    const { user, container } = renderRemindersPage();

    await screen.findByRole('article', { name: 'Riego' });

    const toggleButton = screen.getByRole('button', { name: 'Filtros' });
    await user.click(toggleButton);

    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    await expectNoAxeViolations(container);
  });

  it('has zero axe violations on create dialog with validation errors', async () => {
    pageMocks.getReminderPage.mockResolvedValueOnce(buildReminderPage([]));

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', { name: 'Nuevo recordatorio' })
    );

    const dialog = screen.getByRole('dialog', { name: 'Nuevo recordatorio' });
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(within(dialog).getByText('Elige un bancal.')).toBeInTheDocument();
    });

    await expectNoAxeViolations(document.body);
  });

  it.each([
    {
      action: 'Editar riego del 9 de diciembre',
      role: 'dialog',
      name: 'Editar recordatorio'
    },
    {
      action: 'Descartar riego del 9 de diciembre',
      role: 'dialog',
      name: '¿Descartar este recordatorio?'
    },
    {
      action: 'Borrar riego del 9 de diciembre',
      role: 'alertdialog',
      name: '¿Borrar este recordatorio?'
    }
  ] as const)(
    'has zero axe violations on the $name $role',
    async ({ action, role, name }) => {
      const reminder = buildReminder({
        id: reminderId(1),
        scheduledDate: '2026-12-09',
        type: 'watering'
      });
      pageMocks.getReminderPage.mockResolvedValueOnce(
        buildReminderPage([reminder])
      );

      const { user } = renderRemindersPage();

      await user.click(await screen.findByRole('button', { name: action }));

      expect(screen.getByRole(role, { name })).toBeInTheDocument();
      await expectNoAxeViolations(document.body);
    }
  );
});
