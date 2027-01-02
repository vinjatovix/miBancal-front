import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../src/shared/errors/NetworkError';
import { PreconditionFailedError } from '../../../src/shared/errors/PreconditionFailedError';
import type { Reminder } from '../../../src/types/Reminder/Reminder';
import { buildAnomalySummary } from '../../fixtures/anomalies/buildAnomalySummary';
import { buildWateringEntry } from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildPlantLayoutInfo } from '../../fixtures/plants/buildPlantLayoutInfo';
import {
  buildGardenBed,
  buildGardenCrop,
  LETTUCE_PLANT_ID,
  SECOND_TOMATO_CROP_ID,
  TOMATO_PLANT_ID
} from '../../fixtures/reminders/buildGardenBed';
import {
  buildCompletedReminder,
  buildDismissedReminder,
  buildReminder,
  REMINDER_BED_ID,
  REMINDER_CROP_ID,
  reminderId
} from '../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../fixtures/reminders/buildReminderPage';
import { renderJournalPage } from '../journal/journalPageHarness';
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

const RECORDED = 'Hecho. Está anotado en el cuaderno.';
const COMPLETE = /^Completar /;
const SUBMIT = 'Completar y anotar';
const COMPLETED_ROUTE = '/journal?tab=agenda&agendaStatus=completed';
const TOMATO = 'Tomate';
const LETTUCE = 'Lechuga';

beforeEach(() => {
  setUpRemindersPage();
  for (const mock of Object.values(pageMocks)) mock.mockReset();
  pageMocks.getAnomalySummariesBySlugs.mockResolvedValue([]);
  pageMocks.getBedList.mockResolvedValue([
    buildGardenBed({
      plantInstances: [
        buildGardenCrop(),
        buildGardenCrop({
          id: SECOND_TOMATO_CROP_ID,
          plantId: LETTUCE_PLANT_ID
        })
      ]
    })
  ]);
  pageMocks.getPlantsByIds.mockResolvedValue(
    new Map([
      [
        TOMATO_PLANT_ID,
        buildPlantLayoutInfo({ id: TOMATO_PLANT_ID, primaryName: TOMATO })
      ],
      [
        LETTUCE_PLANT_ID,
        buildPlantLayoutInfo({ id: LETTUCE_PLANT_ID, primaryName: LETTUCE })
      ]
    ])
  );
});

afterEach(tearDownRemindersPage);

function reminderToday(overrides: Partial<Reminder> = {}): Reminder {
  return buildReminder({
    id: reminderId(1),
    scheduledDate: PAGE_TODAY,
    version: 4,
    ...overrides
  });
}

function completedOf(reminder: Reminder): Reminder {
  return buildCompletedReminder({
    ...reminder,
    status: 'completed',
    version: 5
  });
}

function openAgenda(reminder: Reminder, route?: string) {
  pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([reminder]));
  return renderRemindersPage(route);
}

async function pressComplete(reminder: Reminder) {
  const page = openAgenda(reminder);
  await page.user.click(await screen.findByRole('button', { name: COMPLETE }));
  return page;
}

function answerCompletion(
  reminder: Reminder,
  nextReminders: readonly Reminder[] = []
) {
  pageMocks.completeReminder.mockResolvedValue({
    reminder: completedOf(reminder),
    entries: [buildWateringEntry()],
    nextReminders
  });
}

describe('completing a reminder', () => {
  it('records an overdue watering with the day of today and tells the next one', async () => {
    const overdue = reminderToday({ scheduledDate: '2026-12-01' });
    answerCompletion(overdue, [
      reminderToday({ id: reminderId(2), scheduledDate: '2026-12-16' })
    ]);

    await pressComplete(overdue);

    expect(
      await screen.findByText(`${RECORDED} Próximo riego: 16 de diciembre.`)
    ).toBeInTheDocument();
    expect(pageMocks.completeReminder).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: overdue.id, version: 4 }),
      { type: 'watering', date: PAGE_TODAY }
    );
  });

  it('undoes from the notice with the new version', async () => {
    const reminder = reminderToday();
    answerCompletion(reminder);
    pageMocks.getReminderCompletion.mockResolvedValue({
      undo: 'undoable',
      entries: []
    });
    pageMocks.undoReminderCompletion.mockResolvedValue(reminder);
    const { user } = await pressComplete(reminder);

    await user.click(await screen.findByRole('button', { name: 'Deshacer' }));

    expect(
      await screen.findByText(
        'Recordatorio reabierto. La labor ya no está en el cuaderno.'
      )
    ).toBeInTheDocument();
    expect(pageMocks.undoReminderCompletion).toHaveBeenCalledWith(
      expect.objectContaining({ id: reminder.id, version: 5 })
    );
  });

  it('closes without recording when it is already in the log', async () => {
    const reminder = reminderToday();
    pageMocks.updateReminder.mockResolvedValue(completedOf(reminder));
    const { user } = openAgenda(reminder);

    await user.click(
      await screen.findByRole('button', { name: /^Cerrar sin anotar riego/ })
    );

    expect(
      await screen.findByText('Recordatorio cerrado, sin anotar nada.')
    ).toBeInTheDocument();
    expect(pageMocks.updateReminder).toHaveBeenCalledWith(
      expect.objectContaining({ id: reminder.id }),
      { status: 'completed' }
    );
    expect(pageMocks.completeReminder).not.toHaveBeenCalled();
  });

  it('asks for another day when the plants were not in one bed', async () => {
    const reminder = reminderToday();
    pageMocks.completeReminder.mockRejectedValueOnce(
      new ApiError('Invalid', 400, { date: 'crops in several beds' })
    );
    const { user } = await pressComplete(reminder);
    const dialog = await screen.findByRole('dialog', {
      name: 'Completar: riego'
    });
    const day = within(dialog).getByLabelText('Día');
    expect(day).toBeInvalid();
    answerCompletion(reminder);

    await user.clear(day);
    await user.type(day, '2026-12-08');
    await user.click(within(dialog).getByRole('button', { name: SUBMIT }));

    expect(await screen.findByText(RECORDED)).toBeInTheDocument();
    expect(pageMocks.completeReminder).toHaveBeenLastCalledWith(
      expect.anything(),
      { type: 'watering', date: '2026-12-08' }
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('records the harvested plants with their kilos', async () => {
    const reminder = reminderToday({ type: 'harvest' });
    answerCompletion(reminder);
    const { user } = await pressComplete(reminder);
    const dialog = await screen.findByRole('dialog', {
      name: 'Completar: cosecha'
    });

    await user.click(within(dialog).getByRole('button', { name: SUBMIT }));
    expect(
      within(dialog).getByText('Marca al menos una planta.')
    ).toBeInTheDocument();
    expect(pageMocks.completeReminder).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('checkbox', { name: TOMATO }));
    await user.type(
      within(dialog).getByLabelText(`Kilos de ${TOMATO} (opcional)`),
      '1,5'
    );
    await user.click(within(dialog).getByRole('button', { name: SUBMIT }));

    expect(await screen.findByText(RECORDED)).toBeInTheDocument();
    expect(pageMocks.completeReminder).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      {
        type: 'harvest',
        date: PAGE_TODAY,
        harvests: [{ plantId: TOMATO_PLANT_ID, yieldGrams: 1500 }]
      }
    );
  });

  it('leaves out of a harvest what is planned for later', async () => {
    pageMocks.getBedList.mockResolvedValue([
      buildGardenBed({
        plantInstances: [
          buildGardenCrop(),
          buildGardenCrop({
            id: SECOND_TOMATO_CROP_ID,
            plantId: LETTUCE_PLANT_ID,
            sownAt: '2027-03-01'
          })
        ]
      })
    ]);
    const { user } = await pressComplete(reminderToday({ type: 'harvest' }));
    const dialog = await screen.findByRole('dialog');

    expect(
      within(dialog).getByRole('checkbox', { name: TOMATO })
    ).toBeChecked();
    expect(
      within(dialog).queryByRole('checkbox', { name: LETTUCE })
    ).not.toBeInTheDocument();

    const day = within(dialog).getByLabelText('Día');
    await user.clear(day);
    await user.type(day, '2026-09-01');

    expect(
      within(dialog).getByText(/^Ese día aún no había plantas/)
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: SUBMIT })).toBeDisabled();
  });

  it('does not say that the plants are gone when they could not be loaded', async () => {
    pageMocks.getBedList.mockRejectedValue(new ApiError('Broken', 500));

    await pressComplete(reminderToday({ type: 'harvest' }));
    const dialog = await screen.findByRole('dialog');

    expect(
      await within(dialog).findByText('No se han podido cargar las plantas.')
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByText(/^No encontramos las plantas/)
    ).not.toBeInTheDocument();
  });

  it('shows the plants of the current version after someone changed them', async () => {
    const reminder = reminderToday({
      type: 'harvest',
      scope: 'crops',
      plantInstanceIds: [REMINDER_CROP_ID]
    });
    pageMocks.completeReminder.mockRejectedValueOnce(
      new PreconditionFailedError()
    );
    pageMocks.getReminder.mockResolvedValue({
      ...reminder,
      version: 9,
      plantInstanceIds: [SECOND_TOMATO_CROP_ID]
    });
    const { user } = await pressComplete(reminder);
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('checkbox', { name: TOMATO })
    ).toBeChecked();

    await user.click(within(dialog).getByRole('button', { name: SUBMIT }));

    expect(
      await within(dialog).findByRole('checkbox', { name: LETTUCE })
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole('checkbox', { name: TOMATO })
    ).not.toBeInTheDocument();
  });

  it('asks only for the product when the reminder names a pest', async () => {
    pageMocks.getAnomalySummariesBySlugs.mockResolvedValue([
      buildAnomalySummary({ slug: 'pulgon', name: 'Pulgón', category: 'pest' })
    ]);
    const reminder = reminderToday({
      type: 'treatment',
      anomalySlug: 'pulgon'
    });
    answerCompletion(reminder);
    const { user } = await pressComplete(reminder);
    const dialog = await screen.findByRole('dialog', {
      name: 'Completar: tratamiento'
    });
    expect(
      await within(dialog).findByText('Contra: Pulgón')
    ).toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Objetivo')).toBeNull();

    await user.type(
      within(dialog).getByLabelText('Otro producto'),
      'Jabón potásico'
    );
    await user.click(within(dialog).getByRole('button', { name: SUBMIT }));

    expect(await screen.findByText(RECORDED)).toBeInTheDocument();
    expect(pageMocks.completeReminder).toHaveBeenCalledWith(expect.anything(), {
      type: 'treatment',
      date: PAGE_TODAY,
      details: { target: 'pest', product: { name: 'Jabón potásico' } }
    });
  });

  it('keeps what was written when the answer is lost', async () => {
    const reminder = reminderToday({ type: 'fertilization' });
    pageMocks.completeReminder.mockRejectedValueOnce(
      new NetworkError(new Error('offline'))
    );
    pageMocks.getReminder.mockResolvedValue({ ...reminder, version: 9 });
    const { user } = await pressComplete(reminder);
    const dialog = await screen.findByRole('dialog', {
      name: 'Completar: abonado'
    });
    const product = within(dialog).getByLabelText('Otro producto');
    await user.type(product, 'Humus');
    await user.selectOptions(within(dialog).getByLabelText('Método'), 'soil');
    await user.click(within(dialog).getByRole('button', { name: SUBMIT }));

    expect(
      await within(dialog).findByText(
        'No se ha guardado nada. Vuelve a intentarlo.'
      )
    ).toHaveAttribute('role', 'alert');
    expect(product).toHaveValue('Humus');

    answerCompletion(reminder);
    await user.click(within(dialog).getByRole('button', { name: SUBMIT }));

    expect(await screen.findByText(RECORDED)).toBeInTheDocument();
    expect(pageMocks.completeReminder).toHaveBeenLastCalledWith(
      expect.objectContaining({ version: 9 }),
      expect.objectContaining({ type: 'fertilization' })
    );
  });

  it('shows it closed, and by whom, when someone completed it before', async () => {
    const reminder = reminderToday();
    const metadata = { ...reminder.metadata, updatedBy: 'lucia' };
    pageMocks.completeReminder.mockRejectedValueOnce(
      new ApiError('Conflict', 409)
    );
    pageMocks.getReminder.mockResolvedValue({
      ...completedOf(reminder),
      metadata
    });

    await pressComplete(reminder);

    expect(
      await screen.findByText('lucia ya lo había completado.')
    ).toBeInTheDocument();
  });

  it('takes a lost answer as recorded when the reminder is completed by me', async () => {
    const reminder = reminderToday();
    pageMocks.completeReminder.mockRejectedValueOnce(
      new NetworkError(new Error('offline'))
    );
    pageMocks.getReminder.mockResolvedValue({
      ...completedOf(reminder),
      metadata: { ...reminder.metadata, updatedBy: 'hortelano' }
    });

    await pressComplete(reminder);

    expect(await screen.findByText(RECORDED)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeVisible();
  });

  it('says that it does not know when neither answer arrives', async () => {
    const offline = new NetworkError(new Error('offline'));
    pageMocks.completeReminder.mockRejectedValueOnce(offline);
    pageMocks.getReminder.mockRejectedValue(offline);

    await pressComplete(reminderToday());

    expect(
      await screen.findByText(/^No sabemos si se ha guardado\./)
    ).toBeInTheDocument();
  });

  it('offers to close it without recording when its bed is gone', async () => {
    const reminder = reminderToday();
    pageMocks.completeReminder.mockRejectedValueOnce(
      new ApiError('Not found', 404)
    );
    pageMocks.getReminder.mockResolvedValue(reminder);

    await pressComplete(reminder);

    expect(
      await screen.findByText(/Puedes cerrarlo con «Ya está anotado»\.$/)
    ).toBeInTheDocument();
  });

  it('sends one completion after another', async () => {
    const first = reminderToday();
    const second = reminderToday({ id: reminderId(2), type: 'pruning' });
    pageMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([first, second])
    );
    let answerFirst = () => {};
    pageMocks.completeReminder
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            answerFirst = () =>
              resolve({
                reminder: completedOf(first),
                entries: [],
                nextReminders: []
              });
          })
      )
      .mockResolvedValueOnce({
        reminder: completedOf(second),
        entries: [],
        nextReminders: []
      });
    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', { name: /^Completar riego/ })
    );
    await user.click(screen.getByRole('button', { name: /^Completar poda/ }));
    expect(pageMocks.completeReminder).toHaveBeenCalledOnce();

    answerFirst();

    await waitFor(() =>
      expect(pageMocks.completeReminder).toHaveBeenCalledTimes(2)
    );
  });
});

describe('completing a work that is done on the plan', () => {
  const sowing = reminderToday({ type: 'sowing', locationId: 'garden-1' });

  it('goes to the bed on the plan and leaves it pending', async () => {
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([sowing]));
    const { user, router } = renderJournalPage('/journal?tab=agenda', {
      exits: [{ path: '/locations/:id/layout', element: null }]
    });
    await user.click(await screen.findByRole('button', { name: COMPLETE }));

    await user.click(
      await screen.findByRole('button', { name: 'Hacerlo en el plano' })
    );

    expect(router?.state.location.pathname).toBe('/locations/garden-1/layout');
    expect(router?.state.location.search).toBe(`?bed=${REMINDER_BED_ID}`);
    expect(pageMocks.updateReminder).not.toHaveBeenCalled();
  });

  it('only closes it when it is already done', async () => {
    pageMocks.updateReminder.mockResolvedValue(completedOf(sowing));
    const { user } = await pressComplete(sowing);

    await user.click(
      await screen.findByRole('button', { name: 'Ya está hecho' })
    );

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
    expect(pageMocks.updateReminder).toHaveBeenCalledWith(
      expect.objectContaining({ id: sowing.id }),
      { status: 'completed' }
    );
    expect(pageMocks.completeReminder).not.toHaveBeenCalled();
  });
});

describe('reopening a reminder', () => {
  const completed = completedOf(reminderToday());

  async function pressReopen(reminder: Reminder, route = COMPLETED_ROUTE) {
    const page = openAgenda(reminder, route);
    await page.user.click(
      await screen.findByRole('button', { name: /^Reabrir / })
    );
    return page;
  }

  it('warns before losing quantities or notes', async () => {
    pageMocks.getReminderCompletion.mockResolvedValue({
      undo: 'undoable',
      entries: [buildWateringEntry({ details: { amountLiters: 20 } })]
    });
    pageMocks.undoReminderCompletion.mockResolvedValue(reminderToday());
    const { user } = await pressReopen(completed);
    const dialog = await screen.findByRole('alertdialog');
    expect(pageMocks.undoReminderCompletion).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole('button', { name: 'Reabrir y borrar' })
    );

    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    );
    expect(pageMocks.undoReminderCompletion).toHaveBeenCalledOnce();
  });

  it('explains who can reopen it and changes nothing', async () => {
    pageMocks.getReminderCompletion.mockResolvedValue({
      undo: 'forbidden',
      entries: []
    });

    await pressReopen(completed);

    expect(
      await screen.findByText(/^No puedes reabrirlo: solo pueden/)
    ).toBeInTheDocument();
    expect(pageMocks.undoReminderCompletion).not.toHaveBeenCalled();
    expect(pageMocks.updateReminder).not.toHaveBeenCalled();
  });

  it('takes a lost answer as done when the reminder is pending again', async () => {
    pageMocks.getReminderCompletion.mockResolvedValue({
      undo: 'undoable',
      entries: []
    });
    pageMocks.undoReminderCompletion.mockRejectedValue(
      new NetworkError(new Error('offline'))
    );
    pageMocks.getReminder.mockResolvedValue(reminderToday());

    await pressReopen(completed);

    expect(
      await screen.findByText(/^Recordatorio reabierto\. La labor/)
    ).toBeInTheDocument();
  });

  it('reopens a dismissed one without asking what it recorded', async () => {
    pageMocks.updateReminder.mockResolvedValue(reminderToday());

    await pressReopen(
      buildDismissedReminder({ id: reminderId(1) }),
      '/journal?tab=agenda&agendaStatus=dismissed'
    );

    expect(
      await screen.findByText('Recordatorio reabierto.')
    ).toBeInTheDocument();
    expect(pageMocks.getReminderCompletion).not.toHaveBeenCalled();
  });
});
