import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getPlantSummariesByIds } from '../../../src/services/plants.service';
import { ApiError } from '../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../src/shared/errors/NetworkError';
import { PreconditionFailedError } from '../../../src/shared/errors/PreconditionFailedError';
import type { CultivationLogEntry } from '../../../src/types/CultivationLog/CultivationLogEntry';
import type { Reminder } from '../../../src/types/Reminder/Reminder';
import {
  buildBedHarvestEntry,
  buildWateringEntry,
  LOG_TOMATO_ID,
  logEntryId
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { LOG_PLANTS } from '../../fixtures/cultivationLog/buildLogGarden';
import {
  buildCompletedReminder,
  buildReminder,
  REMINDER_USERNAME,
  reminderId
} from '../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../fixtures/reminders/buildReminderPage';
import {
  PAGE_TODAY,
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

const COMPLETED_ROUTE = '/journal?tab=agenda&agendaStatus=completed';
const SAVE = 'Guardar cambios';
const CORRECTED = 'Corregido en el cuaderno.';
const LITERS = 'Litros (opcional)';

const COMPLETED = buildCompletedReminder({
  id: reminderId(1),
  scheduledDate: PAGE_TODAY,
  version: 5
});
const WATERING = buildWateringEntry({
  details: { amountLiters: 12.5 },
  recordedBy: REMINDER_USERNAME
});
const NEW_WATERING = { ...WATERING, id: logEntryId(50) };

beforeEach(() => {
  setUpRemindersPage();
  for (const mock of [
    pageMocks.getReminder,
    pageMocks.correctReminderCompletion,
    pageMocks.getReminderCompletion,
    pageMocks.completeReminder
  ]) {
    mock.mockReset();
  }
});

afterEach(tearDownRemindersPage);

function serveRecorded(entries: readonly CultivationLogEntry[]) {
  pageMocks.getReminderCompletion.mockResolvedValueOnce({
    undo: 'undoable',
    entries
  });
}

function acceptCorrection(reminder: Reminder) {
  pageMocks.correctReminderCompletion.mockResolvedValueOnce({
    reminder: { ...reminder, version: reminder.version + 1 },
    entries: [NEW_WATERING],
    nextReminders: []
  });
}

async function openCorrection(reminder: Reminder = COMPLETED) {
  pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([reminder]));
  const { user } = renderRemindersPage(COMPLETED_ROUTE);
  await user.click(await screen.findByRole('button', { name: /^Corregir / }));
  return user;
}

describe('correcting what a reminder recorded', () => {
  it('opens it filled in and saves the whole work', async () => {
    serveRecorded([WATERING]);
    acceptCorrection(COMPLETED);
    const user = await openCorrection();
    const dialog = await screen.findByRole('dialog', {
      name: 'Corregir: riego'
    });
    const liters = within(dialog).getByLabelText(LITERS);
    expect(liters).toHaveValue('12,5');

    await user.clear(liters);
    await user.type(liters, '20');
    await user.click(within(dialog).getByRole('button', { name: SAVE }));

    expect(await screen.findByText(CORRECTED)).toBeInTheDocument();
    expect(pageMocks.correctReminderCompletion).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: COMPLETED.id, version: 5 }),
      {
        type: 'watering',
        date: WATERING.date,
        details: { amountLiters: 20 }
      }
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('adds details from the notice that says it is done', async () => {
    const pending = buildReminder({
      id: reminderId(1),
      scheduledDate: PAGE_TODAY
    });
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([pending]));
    pageMocks.completeReminder.mockResolvedValue({
      reminder: COMPLETED,
      entries: [WATERING],
      nextReminders: []
    });
    serveRecorded([buildWateringEntry({ details: undefined })]);
    const { user } = renderRemindersPage();
    await user.click(
      await screen.findByRole('button', { name: /^Completar riego/ })
    );

    await user.click(
      await screen.findByRole('button', { name: 'Añadir detalles' })
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Corregir: riego'
    });
    expect(within(dialog).getByLabelText(LITERS)).toHaveValue('');
  });

  it('keeps a harvested plant that is no longer in the garden', async () => {
    vi.mocked(getPlantSummariesByIds).mockResolvedValue(LOG_PLANTS);
    pageMocks.getBedList.mockResolvedValue([]);
    const harvest = buildCompletedReminder({
      id: reminderId(1),
      scheduledDate: PAGE_TODAY,
      type: 'harvest'
    });
    serveRecorded([buildBedHarvestEntry({ plantId: LOG_TOMATO_ID })]);
    acceptCorrection(harvest);
    const user = await openCorrection(harvest);
    const dialog = await screen.findByRole('dialog');

    expect(
      await within(dialog).findByRole('checkbox', { name: 'Tomate' })
    ).toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: SAVE }));

    expect(await screen.findByText(CORRECTED)).toBeInTheDocument();
    expect(pageMocks.correctReminderCompletion).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        harvests: [{ plantId: LOG_TOMATO_ID, yieldGrams: 800 }]
      })
    );
  });

  it.each([
    [
      'notRecorded' as const,
      'Al completarlo no se anotó nada desde aquí, así que no hay nada que corregir.'
    ],
    [
      'forbidden' as const,
      'No puedes corregirlo: solo pueden quien lo completó y el dueño del huerto.'
    ]
  ])('explains why it cannot be corrected when %s', async (undo, text) => {
    pageMocks.getReminderCompletion.mockResolvedValue({ undo, entries: [] });

    await openCorrection();

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('takes a lost answer as saved when the lines are new and mine', async () => {
    serveRecorded([WATERING]);
    const user = await openCorrection();
    const dialog = await screen.findByRole('dialog');
    pageMocks.correctReminderCompletion.mockRejectedValueOnce(
      new NetworkError(new Error('offline'))
    );
    pageMocks.getReminder.mockResolvedValue({ ...COMPLETED, version: 6 });
    serveRecorded([NEW_WATERING]);

    await user.click(within(dialog).getByRole('button', { name: SAVE }));

    expect(await screen.findByText(CORRECTED)).toBeInTheDocument();
  });

  it('does not take a lost answer as saved when the lines are gone', async () => {
    serveRecorded([WATERING]);
    const user = await openCorrection();
    const dialog = await screen.findByRole('dialog');
    pageMocks.correctReminderCompletion.mockRejectedValueOnce(
      new NetworkError(new Error('offline'))
    );
    pageMocks.getReminder.mockResolvedValue({ ...COMPLETED, version: 6 });
    serveRecorded([]);

    await user.click(within(dialog).getByRole('button', { name: SAVE }));

    expect(
      await within(dialog).findByText(/tus datos sustituyen a los nuevos\.$/)
    ).toBeInTheDocument();
    expect(screen.queryByText(CORRECTED)).not.toBeInTheDocument();
  });

  it('keeps the form with the new version when nothing was saved', async () => {
    serveRecorded([WATERING]);
    const user = await openCorrection();
    const dialog = await screen.findByRole('dialog');
    pageMocks.correctReminderCompletion.mockRejectedValueOnce(
      new NetworkError(new Error('offline'))
    );
    pageMocks.getReminder.mockResolvedValue({ ...COMPLETED, version: 6 });
    serveRecorded([WATERING]);
    await user.click(within(dialog).getByRole('button', { name: SAVE }));
    expect(
      await within(dialog).findByText(
        'No se ha guardado nada. Vuelve a intentarlo.'
      )
    ).toBeInTheDocument();

    acceptCorrection(COMPLETED);
    await user.click(within(dialog).getByRole('button', { name: SAVE }));

    expect(await screen.findByText(CORRECTED)).toBeInTheDocument();
    expect(pageMocks.correctReminderCompletion).toHaveBeenLastCalledWith(
      expect.objectContaining({ version: 6 }),
      expect.anything()
    );
  });

  it('warns before replacing what another person corrected meanwhile', async () => {
    serveRecorded([WATERING]);
    const user = await openCorrection();
    const dialog = await screen.findByRole('dialog');
    pageMocks.correctReminderCompletion.mockRejectedValueOnce(
      new PreconditionFailedError()
    );
    pageMocks.getReminder.mockResolvedValue({ ...COMPLETED, version: 6 });
    serveRecorded([{ ...NEW_WATERING, recordedBy: 'lucia' }]);

    await user.click(within(dialog).getByRole('button', { name: SAVE }));

    expect(
      await within(dialog).findByText(/tus datos sustituyen a los nuevos\.$/)
    ).toBeInTheDocument();
    expect(within(dialog).getByLabelText(LITERS)).toHaveValue('12,5');
  });

  it('closes the form when it was reopened meanwhile', async () => {
    serveRecorded([WATERING]);
    const user = await openCorrection();
    const dialog = await screen.findByRole('dialog');
    pageMocks.correctReminderCompletion.mockRejectedValueOnce(
      new ApiError('Conflict', 409)
    );
    pageMocks.getReminder.mockResolvedValue({
      ...COMPLETED,
      status: 'pending'
    });
    pageMocks.getReminderCompletion.mockResolvedValueOnce({
      undo: 'notRecorded',
      entries: []
    });

    await user.click(within(dialog).getByRole('button', { name: SAVE }));

    expect(
      await screen.findByText(/^Ya no se puede corregir/)
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
  });
});
