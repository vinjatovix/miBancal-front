import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import ReminderCard from '../../../../src/pages/reminders/components/ReminderCard/ReminderCard';
import type { ReminderActionHandler } from '../../../../src/pages/reminders/components/ReminderCard/ReminderCardActions';
import type { AgendaItem } from '../../../../src/pages/reminders/utils/agendaGroups';
import type {
  BedOption,
  CropOption
} from '../../../../src/shared/utils/gardenLookup';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import type { AnomalySummary } from '../../../../src/types/Anomaly/Anomaly';
import type { Reminder } from '../../../../src/types/Reminder/Reminder';
import { buildAnomalySummary } from '../../../fixtures/anomalies/buildAnomalySummary';
import {
  buildCompletedReminder,
  buildCropReminder,
  buildDismissedReminder,
  buildReminder,
  REMINDER_BED_ID,
  REMINDER_CROP_ID
} from '../../../fixtures/reminders/buildReminder';
import { buildCropOption } from '../../../fixtures/reminders/buildCropOption';
import { SECOND_TOMATO_CROP_ID } from '../../../fixtures/reminders/buildGardenBed';
import { buildSystemReminder } from '../../../fixtures/reminders/buildSystemReminder';
import {
  UNKNOWN_CAUSE_KIND_REMINDER,
  UNKNOWN_DEFERRAL_REASON_REMINDER,
  UNKNOWN_OUTLOOK_ENTRY_REMINDER,
  UNKNOWN_RESOLUTION_CODE_REMINDER,
  UNKNOWN_SCOPE_REMINDER,
  UNKNOWN_STATUS_REMINDER,
  UNKNOWN_TYPE_REMINDER
} from '../../../fixtures/reminders/unknownValueReminders';

const TODAY = '2026-12-09';

const BED: BedOption = {
  id: REMINDER_BED_ID,
  name: 'Bancal Sur',
  locationName: 'Huerto Norte'
};

const CROP: CropOption = buildCropOption({ plantName: 'Tomate' });

function item(reminder: Reminder, isOverdue = false): AgendaItem {
  return { view: toReminderView(reminder), isOverdue };
}

function renderCard(
  reminder: Reminder,
  options: {
    bed?: BedOption;
    crop?: CropOption;
    crops?: readonly CropOption[];
    anomaly?: AnomalySummary;
    isOverdue?: boolean;
    isBusy?: boolean;
    onAction?: ReminderActionHandler;
  } = {}
) {
  return render(
    <MemoryRouter>
      <ReminderCard
        item={item(reminder, options.isOverdue)}
        today={TODAY}
        bed={options.bed}
        crops={options.crops ?? (options.crop ? [options.crop] : undefined)}
        anomaly={options.anomaly}
        isBusy={options.isBusy}
        onAction={options.onAction}
      />
    </MemoryRouter>
  );
}

describe('ReminderCard', () => {
  it('shows the type and the bed, and leaves the day to its group', () => {
    renderCard(buildReminder(), { bed: BED });

    const card = screen.getByRole('article', { name: 'Riego' });
    expect(card).toHaveAttribute('id', `reminder-${buildReminder().id}`);
    expect(card).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('heading', { level: 4 })).toHaveTextContent(
      'Riego'
    );
    expect(screen.getByText('Bancal Sur')).toBeInTheDocument();
    expect(screen.queryByText('jueves, 10 de diciembre')).toBeNull();
  });

  it('shows the day of a pending reminder of the overdue group', () => {
    renderCard(buildReminder({ scheduledDate: '2026-12-08' }), { bed: BED });

    expect(screen.getByText('martes, 8 de diciembre')).toBeInTheDocument();
  });

  it.each([
    ['with variety', CROP, 'Tomate · San Marzano · sembrado el 1 de octubre'],
    [
      'without variety',
      { ...CROP, variety: undefined, sownAt: '2026-11-01' },
      'Tomate · sembrado el 1 de noviembre'
    ]
  ])('names the crop %s and sowing day', (_label, crop, expected) => {
    renderCard(buildCropReminder(), { bed: BED, crop });

    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it('names and counts the plants of a set', () => {
    renderCard(
      buildCropReminder({
        plantInstanceIds: [REMINDER_CROP_ID, SECOND_TOMATO_CROP_ID, 'gone']
      }),
      {
        bed: BED,
        crops: [CROP, { ...CROP, id: SECOND_TOMATO_CROP_ID }]
      }
    );

    expect(screen.getByText('Tomate · 3 plantas')).toBeInTheDocument();
  });

  it('counts the plants of a thinning when none of them exists any more', () => {
    renderCard(
      buildCropReminder({
        type: 'thinning',
        plantInstanceIds: ['gone-1', 'gone-2', 'gone-3']
      }),
      { bed: BED, crops: [], onAction: vi.fn() }
    );

    const card = screen.getByRole('article', { name: 'Aclareo' });
    expect(within(card).getByText('3 plantas')).toBeInTheDocument();
    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
    expect(
      within(card).getByRole('button', { name: /^Completar aclareo/ })
    ).toBeEnabled();
  });

  it('shows notes as plain text', () => {
    renderCard(buildReminder({ notes: '<b>Regar</b> al alba' }), { bed: BED });

    expect(screen.getByText('<b>Regar</b> al alba')).toBeInTheDocument();
  });

  it('shows the closing day of a completed reminder', () => {
    renderCard(buildCompletedReminder(), { bed: BED });

    expect(screen.getByText('Completado')).toBeInTheDocument();
    expect(screen.getByText('Completado el 9 dic 2026')).toBeInTheDocument();
  });

  it('shows the closing day and the reason of a dismissed reminder', () => {
    renderCard(buildDismissedReminder(), { bed: BED });

    expect(screen.getByText('Descartado')).toBeInTheDocument();
    expect(screen.getByText('Descartado el 9 dic 2026')).toBeInTheDocument();
    expect(screen.getByText('Motivo: Ha llovido mucho')).toBeInTheDocument();
  });

  it('marks an overdue reminder with icon and text', () => {
    renderCard(buildReminder(), { bed: BED, isOverdue: true });

    expect(screen.getByText('Vencido')).toBeInTheDocument();
  });

  it('falls back when the bed and crop are missing', () => {
    renderCard(buildCropReminder());

    expect(screen.getByText('Bancal no disponible')).toBeInTheDocument();
    expect(screen.getByText('Cultivo no disponible')).toBeInTheDocument();
  });

  it('falls back when the plant name is missing from the crop', () => {
    renderCard(buildCropReminder(), {
      bed: BED,
      crop: { ...CROP, plantName: undefined }
    });

    expect(
      screen.getByText(
        'Planta no disponible · San Marzano · sembrado el 1 de octubre'
      )
    ).toBeInTheDocument();
  });

  it.each([
    ['type', UNKNOWN_TYPE_REMINDER, 'Tipo no disponible'],
    ['status', UNKNOWN_STATUS_REMINDER, 'Estado no disponible']
  ])('shows an unknown %s as not available', (_field, reminder, text) => {
    renderCard(reminder, { bed: BED });

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('renders an unknown scope without a crop line', () => {
    renderCard(UNKNOWN_SCOPE_REMINDER, { bed: BED });

    expect(screen.getByRole('article')).toBeInTheDocument();
    expect(screen.queryByText('Cultivo no disponible')).not.toBeInTheDocument();
  });

  it('shows the edit button for pending reminders and triggers onAction on click', async () => {
    const user = userEvent.setup();
    const handleAction = vi.fn();
    const reminder = buildReminder();

    renderCard(reminder, { bed: BED, onAction: handleAction });

    const editButton = screen.getByRole('button', {
      name: 'Editar riego del 10 de diciembre'
    });
    expect(editButton).toBeInTheDocument();
    await user.click(editButton);
    expect(handleAction).toHaveBeenCalledWith(
      'edit',
      expect.objectContaining({ id: reminder.id }),
      editButton
    );
  });

  it.each([
    ['completed', buildCompletedReminder()],
    ['dismissed', buildDismissedReminder()]
  ])(
    'shows the reopen hint instead of the edit button for %s reminders',
    (_status, reminder) => {
      const handleAction = vi.fn();

      renderCard(reminder, { bed: BED, onAction: handleAction });

      expect(
        screen.getByRole('button', { name: /^Reabrir/ })
      ).toHaveAccessibleDescription(
        'Para cambiar el día, el tipo o las notas, primero reábrelo.'
      );
      expect(
        screen.queryByRole('button', { name: /Editar/ })
      ).not.toBeInTheDocument();
    }
  );

  it.each([
    ['complete', 'Completar riego del 10 de diciembre'],
    ['dismiss', 'Descartar riego del 10 de diciembre'],
    ['delete', 'Borrar riego del 10 de diciembre']
  ])('triggers %s action handler on click', async (action, buttonName) => {
    const user = userEvent.setup();
    const handleAction = vi.fn();
    const reminder = buildReminder();

    renderCard(reminder, { bed: BED, onAction: handleAction });

    const button = screen.getByRole('button', { name: buttonName });
    await user.click(button);

    expect(handleAction).toHaveBeenCalledWith(
      action,
      expect.objectContaining({ id: reminder.id }),
      button
    );
  });

  it('triggers reopen action on completed reminder', async () => {
    const user = userEvent.setup();
    const handleAction = vi.fn();
    const reminder = buildCompletedReminder();

    renderCard(reminder, { bed: BED, onAction: handleAction });

    const button = screen.getByRole('button', {
      name: 'Reabrir riego del 10 de diciembre'
    });
    await user.click(button);

    expect(handleAction).toHaveBeenCalledWith(
      'reopen',
      expect.objectContaining({ id: reminder.id }),
      button
    );
  });

  it('disables all action buttons and marks group as busy when isBusy is true', () => {
    const handleAction = vi.fn();
    const reminder = buildReminder();

    renderCard(reminder, { bed: BED, isBusy: true, onAction: handleAction });

    const group = screen.getByRole('group', {
      name: 'Acciones de riego del 10 de diciembre'
    });
    expect(group).toHaveAttribute('aria-busy', 'true');
    const buttons = within(group).getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual([
      'Completar',
      'Ya está anotado',
      'Descartar',
      'Editar',
      'Borrar'
    ]);
    for (const button of buttons) {
      expect(button).toBeDisabled();
    }
  });

  it('shows anomaly risk with name and link for system reminder', () => {
    const reminder = buildSystemReminder('weatherRisk', {
      overrides: { anomalySlug: 'mildiu' }
    });
    const anomaly = buildAnomalySummary({
      slug: 'mildiu',
      name: 'Mildiu de la patata'
    });

    renderCard(reminder, { bed: BED, anomaly });

    expect(screen.getByText('Creado por la app')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Lo sugiere la app porque el tiempo favorece Mildiu de la patata.'
      )
    ).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Mildiu de la patata' });
    expect(link).toHaveAttribute('href', '/anomalies/mildiu');
  });

  it('shows follow-up cause for follow-up system reminder', () => {
    const reminder = buildSystemReminder('followUp');

    renderCard(reminder, { bed: BED });

    expect(
      screen.getByText('Lo sugiere la app para seguir una tarea anterior.')
    ).toBeInTheDocument();
  });

  it('shows rain deferral line when present', () => {
    const reminder = buildSystemReminder('weatherRisk', {
      deferral: { originalDate: '2026-12-08', reason: 'rain' }
    });

    renderCard(reminder, { bed: BED });

    expect(
      screen.getByText('Movido por lluvia desde el 8 de diciembre.')
    ).toBeInTheDocument();
  });

  it('shows both resolution sentence and user reason on closed reminder', () => {
    const reminder = buildSystemReminder('weatherRisk', {
      resolutionCode: 'actionLogged',
      overrides: { dismissedReason: 'Ya lo hice' }
    });

    renderCard(reminder, { bed: BED });

    expect(
      screen.getByText('Lo cerró la app: ya registraste esta tarea.')
    ).toBeInTheDocument();
    expect(screen.getByText('Motivo: Ya lo hice')).toBeInTheDocument();
  });

  it.each([
    [
      'cause',
      UNKNOWN_CAUSE_KIND_REMINDER,
      'Lo sugiere la app. Motivo no disponible.'
    ],
    [
      'outlook entry',
      UNKNOWN_OUTLOOK_ENTRY_REMINDER,
      'Lo sugiere la app por mildiu. Detalle no disponible.'
    ],
    [
      'deferral reason',
      UNKNOWN_DEFERRAL_REASON_REMINDER,
      'Movido por la app desde el 8 de diciembre. Motivo no disponible.'
    ],
    [
      'resolution code',
      UNKNOWN_RESOLUTION_CODE_REMINDER,
      'Lo cerró la app. Motivo no disponible.'
    ]
  ])('renders friendly fallback for unknown %s', (_field, reminder, text) => {
    renderCard(reminder, { bed: BED });

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('renders retired anomaly slug without a link when missing from catalog', () => {
    const reminder = buildSystemReminder('weatherRisk', {
      overrides: { anomalySlug: 'oruga-del-tomate' }
    });

    renderCard(reminder, { bed: BED });

    expect(
      screen.getByText('oruga-del-tomate (ya no está en el catálogo)')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /oruga/ })
    ).not.toBeInTheDocument();
  });
});
