import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../src/shared/errors/NetworkError';
import { PreconditionFailedError } from '../../../src/shared/errors/PreconditionFailedError';
import type { CompletedReminder } from '../../../src/types/Reminder/ReminderCompletion';
import { buildAnomalySummary } from '../../fixtures/anomalies/buildAnomalySummary';
import {
  buildCompletedReminder,
  buildCropReminder,
  buildDismissedReminder,
  buildReminder,
  reminderId,
  REMINDER_BED_ID,
  REMINDER_CROP_ID
} from '../../fixtures/reminders/buildReminder';
import { buildSystemReminder } from '../../fixtures/reminders/buildSystemReminder';
import { buildReminderPage } from '../../fixtures/reminders/buildReminderPage';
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

beforeEach(setUpRemindersPage);
afterEach(tearDownRemindersPage);

function groupTitles(): string[] {
  return screen
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent ?? '')
    .filter(
      (title) =>
        title !== 'Nuevo recordatorio' &&
        title !== 'Editar recordatorio' &&
        title !== '¿Descartar este recordatorio?' &&
        title !== '¿Borrar este recordatorio?'
    );
}

describe('RemindersPage', () => {
  it('shows the heading and a loader on the first load', async () => {
    pageMocks.getReminderPage.mockReturnValue(new Promise(() => {}));

    renderRemindersPage();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Agenda' })
    ).toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent('Cargando');
  });

  it('shows the list error and retries', async () => {
    pageMocks.getReminderPage
      .mockRejectedValueOnce(new NetworkError(new Error('offline')))
      .mockResolvedValue(buildReminderPage([buildReminder()]));

    const { user } = renderRemindersPage();

    await user.click(await screen.findByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('article', { name: 'Riego' })
    ).toBeInTheDocument();
  });

  it('keeps the list when the garden lookup fails', async () => {
    pageMocks.getBedList.mockRejectedValue(
      new NetworkError(new Error('offline'))
    );
    pageMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([buildReminder()])
    );

    renderRemindersPage();

    expect(
      await screen.findByText('No hemos podido cargar tus bancales y cultivos.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeEnabled();
    expect(screen.getByText('Bancal no disponible')).toBeInTheDocument();
  });

  it('asks for a bed when the user has none', async () => {
    pageMocks.getBedList.mockResolvedValue([]);
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));

    renderRemindersPage();

    expect(
      await screen.findByRole('link', { name: 'Ir a mis localizaciones' })
    ).toHaveAttribute('href', '/locations');
  });

  it('shows the general empty state', async () => {
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));

    renderRemindersPage();

    expect(
      await screen.findByText('No tienes tareas pendientes.')
    ).toBeInTheDocument();
  });

  it('shows the filtered empty state and clears the filters', async () => {
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));

    const { user, probe } = renderRemindersPage(
      '/journal?tab=agenda&agendaType=watering'
    );

    const empty = await screen.findByText(
      'No hay recordatorios con estos filtros.'
    );
    await user.click(
      within(empty.parentElement ?? document.body).getByRole('button', {
        name: 'Quitar filtros'
      })
    );

    await waitFor(() => expect(probe.search).toBe('?tab=agenda'));
    await waitFor(() =>
      expect(pageMocks.getReminderPage).toHaveBeenLastCalledWith({
        status: 'pending',
        page: 1,
        limit: 50
      })
    );
  });

  it('groups overdue, today and later days in order', async () => {
    pageMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([
        buildReminder({ id: reminderId(1), scheduledDate: '2026-12-08' }),
        buildReminder({ id: reminderId(2), scheduledDate: '2026-12-09' }),
        buildReminder({ id: reminderId(3), scheduledDate: '2026-12-12' })
      ])
    );

    renderRemindersPage();

    await screen.findAllByRole('article');
    expect(groupTitles()).toEqual([
      'Vencidos',
      'Hoy',
      'sábado, 12 de diciembre'
    ]);
  });

  it('groups completed reminders by day with the closing date', async () => {
    pageMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([buildCompletedReminder()])
    );

    renderRemindersPage('/journal?tab=agenda&agendaStatus=completed');

    expect(
      await screen.findByText(/^Completado el 9 dic 2026$/)
    ).toBeInTheDocument();
    expect(groupTitles()).toEqual(['Mañana']);
    expect(pageMocks.getReminderPage).toHaveBeenCalledWith({
      status: 'completed',
      page: 1,
      limit: 50
    });
  });

  it('hides the new reminder button when the user has no beds', async () => {
    pageMocks.getBedList.mockResolvedValue([]);
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));

    renderRemindersPage();

    await screen.findByRole('link', { name: 'Ir a mis localizaciones' });
    expect(
      screen.queryByRole('button', { name: 'Nuevo recordatorio' })
    ).not.toBeInTheDocument();
  });

  it('creates a bed reminder from the empty agenda', async () => {
    const bedReminder = buildReminder({
      id: reminderId(10),
      scope: 'bed',
      bedId: REMINDER_BED_ID,
      type: 'watering',
      scheduledDate: '2026-12-09'
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(buildReminderPage([]));
    pageMocks.createReminder.mockResolvedValueOnce(bedReminder);

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', { name: 'Nuevo recordatorio' })
    );
    const createBedDialog = screen.getByRole('dialog', {
      name: 'Nuevo recordatorio'
    });
    await user.selectOptions(
      within(createBedDialog).getByRole('combobox', { name: 'Bancal' }),
      REMINDER_BED_ID
    );
    await user.selectOptions(
      within(createBedDialog).getByRole('combobox', { name: 'Tipo de tarea' }),
      'watering'
    );
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([bedReminder])
    );
    await user.click(
      within(createBedDialog).getByRole('button', { name: 'Guardar' })
    );

    expect(await screen.findByText('Recordatorio creado.')).toBeInTheDocument();
    expect(
      await screen.findByRole('article', { name: 'Riego' })
    ).toBeInTheDocument();
  });

  it('creates a crop reminder from the empty agenda', async () => {
    const cropReminder = buildCropReminder({
      id: reminderId(11),
      bedId: REMINDER_BED_ID,
      plantInstanceIds: [REMINDER_CROP_ID],
      type: 'pruning',
      scheduledDate: '2026-12-10'
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(buildReminderPage([]));
    pageMocks.createReminder.mockResolvedValueOnce(cropReminder);

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', { name: 'Nuevo recordatorio' })
    );
    const createCropDialog = screen.getByRole('dialog', {
      name: 'Nuevo recordatorio'
    });
    await user.click(
      within(createCropDialog).getByRole('radio', { name: 'Un cultivo' })
    );
    await user.selectOptions(
      within(createCropDialog).getByRole('combobox', { name: 'Bancal' }),
      REMINDER_BED_ID
    );
    await user.selectOptions(
      within(createCropDialog).getByRole('combobox', { name: 'Cultivo' }),
      'Tomate · San Marzano · 1 planta'
    );
    await user.selectOptions(
      within(createCropDialog).getByRole('combobox', { name: 'Tipo de tarea' }),
      'pruning'
    );
    await user.clear(within(createCropDialog).getByLabelText('Día'));
    await user.type(
      within(createCropDialog).getByLabelText('Día'),
      '2026-12-10'
    );
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([cropReminder])
    );
    await user.click(
      within(createCropDialog).getByRole('button', { name: 'Guardar' })
    );

    expect(
      await screen.findByRole('article', { name: 'Poda' })
    ).toBeInTheDocument();
    expect(groupTitles()).toEqual(['Mañana']);
  });

  it('moves the card to the new group when editing the day', async () => {
    const reminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09',
      type: 'watering'
    });
    const updatedReminder = {
      ...reminder,
      scheduledDate: '2026-12-12'
    };
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );
    pageMocks.updateReminder.mockResolvedValue(updatedReminder);

    const { user } = renderRemindersPage();

    await screen.findByRole('article', { name: 'Riego' });
    expect(groupTitles()).toEqual(['Hoy']);

    await user.click(
      screen.getByRole('button', { name: 'Editar riego del 9 de diciembre' })
    );
    const editDialog = screen.getByRole('dialog', {
      name: 'Editar recordatorio'
    });
    await user.clear(within(editDialog).getByLabelText('Día'));
    await user.type(within(editDialog).getByLabelText('Día'), '2026-12-12');
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([updatedReminder])
    );
    await user.click(
      within(editDialog).getByRole('button', { name: 'Guardar cambios' })
    );

    expect(await screen.findByText('Cambios guardados.')).toBeInTheDocument();
    await waitFor(() =>
      expect(groupTitles()).toEqual(['sábado, 12 de diciembre'])
    );
  });

  it('preserves active filters and view when creating an excluded reminder', async () => {
    const createdReminder = buildReminder({
      type: 'watering',
      scheduledDate: '2026-12-09'
    });
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([]));
    pageMocks.createReminder.mockResolvedValue(createdReminder);

    const { user, probe } = renderRemindersPage(
      '/journal?tab=agenda&agendaType=pruning'
    );

    await screen.findByText('No hay recordatorios con estos filtros.');

    await user.click(
      screen.getByRole('button', { name: 'Nuevo recordatorio' })
    );
    const createDialog = screen.getByRole('dialog', {
      name: 'Nuevo recordatorio'
    });
    await user.selectOptions(
      within(createDialog).getByRole('combobox', { name: 'Bancal' }),
      REMINDER_BED_ID
    );
    await user.selectOptions(
      within(createDialog).getByRole('combobox', { name: 'Tipo de tarea' }),
      'watering'
    );
    await user.click(
      within(createDialog).getByRole('button', { name: 'Guardar' })
    );

    expect(await screen.findByText('Recordatorio creado.')).toBeInTheDocument();
    expect(probe.search).toBe('?tab=agenda&agendaType=pruning');
    expect(
      screen.getByText('No hay recordatorios con estos filtros.')
    ).toBeInTheDocument();
  });

  it('completes a reminder with its work of today and says so', async () => {
    const reminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09',
      type: 'watering'
    });
    const completed = buildCompletedReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09',
      type: 'watering'
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );
    pageMocks.completeReminder.mockResolvedValueOnce({
      reminder: completed,
      entries: [],
      nextReminders: []
    });

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Completar riego del 9 de diciembre'
      })
    );

    expect(
      await screen.findByText('Hecho. Está anotado en el cuaderno.')
    ).toBeInTheDocument();
    expect(pageMocks.completeReminder).toHaveBeenCalledWith(
      expect.objectContaining({ id: reminderId(1) }),
      { type: 'watering', date: '2026-12-09' }
    );
  });

  it('reopens as before a reminder that recorded nothing', async () => {
    const completed = buildCompletedReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-10',
      type: 'watering'
    });
    const pending = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-10',
      type: 'watering'
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([completed])
    );
    pageMocks.getReminderCompletion.mockResolvedValueOnce({
      undo: 'notRecorded',
      entries: []
    });
    pageMocks.updateReminder.mockResolvedValueOnce(pending);

    const { user } = renderRemindersPage(
      '/journal?tab=agenda&agendaStatus=completed'
    );

    await user.click(
      await screen.findByRole('button', {
        name: 'Reabrir riego del 10 de diciembre'
      })
    );

    expect(
      await screen.findByText('Recordatorio reabierto.')
    ).toBeInTheDocument();
    expect(pageMocks.updateReminder).toHaveBeenCalledWith(
      expect.objectContaining({ id: reminderId(1) }),
      { status: 'pending' }
    );
  });

  it('dismisses a reminder with optional reason and shows reason on card', async () => {
    const reminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09',
      type: 'watering'
    });
    const dismissed = buildDismissedReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09',
      type: 'watering',
      dismissedReason: 'Lluvia persistente'
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );
    pageMocks.updateReminder.mockResolvedValueOnce(dismissed);

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Descartar riego del 9 de diciembre'
      })
    );

    const dialog = screen.getByRole('dialog', {
      name: '¿Descartar este recordatorio?'
    });
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Motivo (opcional)' }),
      'Lluvia persistente'
    );
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([dismissed])
    );
    await user.click(within(dialog).getByRole('button', { name: 'Descartar' }));

    expect(
      await screen.findByText('Recordatorio descartado.')
    ).toBeInTheDocument();
    expect(pageMocks.updateReminder).toHaveBeenCalledWith(
      expect.objectContaining({ id: reminderId(1) }),
      { status: 'dismissed', dismissedReason: 'Lluvia persistente' }
    );
    expect(
      await screen.findByText('Motivo: Lluvia persistente')
    ).toBeInTheDocument();
  });

  it('deletes a reminder and returns focus to heading', async () => {
    const reminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09',
      type: 'watering'
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );
    pageMocks.deleteReminder.mockResolvedValueOnce(undefined);

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Borrar riego del 9 de diciembre'
      })
    );

    const dialog = screen.getByRole('alertdialog', {
      name: '¿Borrar este recordatorio?'
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(buildReminderPage([]));
    await user.click(within(dialog).getByRole('button', { name: 'Borrar' }));

    expect(
      await screen.findByText('Recordatorio borrado.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Agenda' })
    ).toHaveFocus();
  });

  it('disables action buttons while an action is pending', async () => {
    const reminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09',
      type: 'watering'
    });
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([reminder]));
    let resolveMutation!: () => void;
    const pendingPromise = new Promise<CompletedReminder>((res) => {
      resolveMutation = () => res({ reminder, entries: [], nextReminders: [] });
    });
    pageMocks.completeReminder.mockReturnValueOnce(pendingPromise);

    const { user } = renderRemindersPage();

    const completeButton = await screen.findByRole('button', {
      name: 'Completar riego del 9 de diciembre'
    });
    await user.click(completeButton);

    const group = screen.getByRole('group', {
      name: 'Acciones de riego del 9 de diciembre'
    });
    expect(group).toHaveAttribute('aria-busy', 'true');
    expect(completeButton).toBeDisabled();

    await act(async () => resolveMutation());
  });

  it('asks to try again when another change happened at the same time', async () => {
    const reminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09',
      type: 'watering'
    });
    pageMocks.getReminderPage.mockResolvedValue(buildReminderPage([reminder]));
    pageMocks.completeReminder.mockRejectedValueOnce(
      new ApiError('conflict', 409)
    );
    pageMocks.getReminder.mockResolvedValueOnce(reminder);

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Completar riego del 9 de diciembre'
      })
    );

    expect(
      await screen.findByText(
        'No se ha guardado porque hubo otro cambio a la vez. Vuelve a intentarlo.'
      )
    ).toBeInTheDocument();
  });

  it('renders a system reminder with pest name and link', async () => {
    const reminder = buildSystemReminder('weatherRisk', {
      overrides: {
        id: reminderId(1),
        scheduledDate: '2026-12-09',
        anomalySlug: 'mildiu'
      }
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );
    pageMocks.getAnomalySummariesBySlugs.mockResolvedValueOnce([
      buildAnomalySummary({ slug: 'mildiu', name: 'Mildiu de la patata' })
    ]);

    renderRemindersPage();

    expect(await screen.findByText('Creado por la app')).toBeInTheDocument();
    const link = await screen.findByRole('link', {
      name: 'Mildiu de la patata'
    });
    expect(link).toHaveAttribute('href', '/anomalies/mildiu');
  });

  it('renders anomaly slug without link when missing from catalog', async () => {
    const reminder = buildSystemReminder('weatherRisk', {
      overrides: {
        id: reminderId(1),
        scheduledDate: '2026-12-09',
        anomalySlug: 'oruga-del-tomate'
      }
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );
    pageMocks.getAnomalySummariesBySlugs.mockResolvedValueOnce([]);

    renderRemindersPage();

    expect(
      await screen.findByText('oruga-del-tomate (ya no está en el catálogo)')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /oruga/ })
    ).not.toBeInTheDocument();
  });

  it('renders rain deferral line when reminder was deferred by rain', async () => {
    const reminder = buildSystemReminder('weatherRisk', {
      overrides: { id: reminderId(1), scheduledDate: '2026-12-09' },
      deferral: { originalDate: '2026-12-08', reason: 'rain' }
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );

    renderRemindersPage();

    expect(
      await screen.findByText('Movido por lluvia desde el 8 de diciembre.')
    ).toBeInTheDocument();
  });

  it('shows warning toast on complete 412 and reloads reminder without retrying', async () => {
    const reminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09',
      version: 1
    });
    const freshReminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09',
      version: 2
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );
    pageMocks.completeReminder.mockRejectedValueOnce(
      new PreconditionFailedError()
    );
    pageMocks.getReminder.mockResolvedValueOnce(freshReminder);

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Completar riego del 9 de diciembre'
      })
    );

    expect(
      await screen.findByText(
        'Este recordatorio cambió mientras tanto. Ya ves la versión actual: revísala y vuelve a intentarlo.'
      )
    ).toBeInTheDocument();
    expect(pageMocks.getReminder).toHaveBeenCalledWith(reminderId(1));
    expect(pageMocks.completeReminder).toHaveBeenCalledTimes(1);
  });

  it('evicts reminder from page with error toast on complete 404', async () => {
    const reminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09'
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );
    pageMocks.completeReminder.mockRejectedValueOnce(
      new ApiError('Not Found', 404)
    );
    pageMocks.getReminder.mockRejectedValueOnce(new ApiError('Not Found', 404));
    pageMocks.getReminderPage.mockResolvedValueOnce(buildReminderPage([]));

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Completar riego del 9 de diciembre'
      })
    );

    expect(
      await screen.findByText('Este recordatorio ya no existe.')
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('article')).not.toBeInTheDocument()
    );
  });

  it('shows error toast on dismiss 409 typeLocked', async () => {
    const reminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09'
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );
    pageMocks.updateReminder.mockRejectedValueOnce(
      new ApiError('typeLocked', 409)
    );

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Descartar riego del 9 de diciembre'
      })
    );

    const dialog = screen.getByRole('dialog', {
      name: '¿Descartar este recordatorio?'
    });
    await user.click(within(dialog).getByRole('button', { name: 'Descartar' }));

    expect(
      await screen.findByText(
        'No puedes cambiar el tipo: lo creó la app o está enlazado a una plaga o enfermedad.'
      )
    ).toBeInTheDocument();
  });

  it('evicts reminder and closes dialog with error toast on delete 404', async () => {
    const reminder = buildReminder({
      id: reminderId(1),
      scheduledDate: '2026-12-09'
    });
    pageMocks.getReminderPage.mockResolvedValueOnce(
      buildReminderPage([reminder])
    );
    pageMocks.deleteReminder.mockRejectedValueOnce(
      new ApiError('Not Found', 404)
    );
    pageMocks.getReminderPage.mockResolvedValueOnce(buildReminderPage([]));

    const { user } = renderRemindersPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Borrar riego del 9 de diciembre'
      })
    );

    const dialog = screen.getByRole('alertdialog', {
      name: '¿Borrar este recordatorio?'
    });
    await user.click(within(dialog).getByRole('button', { name: 'Borrar' }));

    expect(
      await screen.findByText('Este recordatorio ya no existe.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('article')).not.toBeInTheDocument()
    );
  });
});
