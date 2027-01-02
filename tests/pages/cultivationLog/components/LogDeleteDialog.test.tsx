import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import LogDeleteDialog from '../../../../src/pages/cultivationLog/components/LogDeleteDialog/LogDeleteDialog';
import {
  DELETION_CHECKS,
  type DeletionCheck
} from '../../../../src/pages/cultivationLog/hooks/useLogDeletion';
import type { LogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import {
  buildBedHarvestEntry,
  buildHarvestEntry,
  buildPrickingOutEntry,
  buildSeedlingPlantingEntry,
  buildSowingEntry,
  buildThinningEntry,
  buildTransplantEntry,
  buildTransplantSetEntry,
  buildWateringEntry,
  LOG_CROP_ID,
  LOG_RETIRED_CROP_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogEntryView } from '../../../fixtures/cultivationLog/buildLogEntryView';
import { buildLogIndex } from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildLogNames } from '../../../fixtures/cultivationLog/buildLogNames';
import { buildCompletedReminder } from '../../../fixtures/reminders/buildReminder';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

const TODAY = '2026-12-09';

const PLANTS_STAY_BOUGHT =
  'Se borra la línea del cuaderno. Las plantas siguen marcadas como compradas. La línea volverá si corriges su día o su vivero, o si pulsas «Ya lo he plantado».';

function namesWithHistory(
  plantInstanceIds: readonly string[],
  sources: Parameters<typeof buildLogIndex>[0] = {}
) {
  const kept = plantInstanceIds.map((plantInstanceId) =>
    buildCropHistoryEntry({ plantInstanceId })
  );
  return buildLogNames({
    cropsById: buildLogIndex({ ...sources, kept }).cropsById
  });
}

const NOTHING_TO_REOPEN: DeletionCheck = {
  status: DELETION_CHECKS.ready,
  reopenable: []
};

function renderDialog(
  view: LogEntryView,
  isDeleting = false,
  check: DeletionCheck = NOTHING_TO_REOPEN
) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  renderWithProviders(
    <LogDeleteDialog
      view={view}
      today={TODAY}
      check={check}
      isDeleting={isDeleting}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
  const dialog = screen.getByRole('alertdialog', {
    name: '¿Borrar esta labor?'
  });
  return { dialog, onConfirm, onCancel, user: userEvent.setup() };
}

describe('LogDeleteDialog', () => {
  it.each([
    [
      'a crop',
      buildHarvestEntry({ date: '2026-07-10' }),
      'Vas a borrar: cosecha de Tomate Cherry del 10 de julio en Bancal norte.'
    ],
    [
      'a species',
      buildBedHarvestEntry({ date: '2026-07-10' }),
      'Vas a borrar: cosecha de Judía del 10 de julio en Bancal norte.'
    ],
    [
      'neither of them',
      buildWateringEntry({ date: '2026-07-10' }),
      'Vas a borrar: riego del 10 de julio en Bancal norte.'
    ]
  ])('names the entry with %s', (_label, entry, text) => {
    const { dialog } = renderDialog(buildLogEntryView(entry));

    expect(within(dialog).getByText(text)).toBeInTheDocument();
    expect(
      within(dialog).getByText('El borrado es definitivo.')
    ).toBeInTheDocument();
  });

  it.each([
    [
      'the plants of a sowing stay in the bed without being confirmed',
      buildSowingEntry(),
      'Sus plantas siguen en el bancal, pero dejan de constar como sembradas aquí.'
    ],
    [
      'a thinning cannot be recorded again',
      buildThinningEntry(),
      'Solo se borra la línea del cuaderno y no la podrás volver a anotar.'
    ],
    [
      'a transplant of several plants is deleted for all of them',
      buildTransplantSetEntry(),
      'Se borrará para las 2 plantas. El borrado es definitivo.'
    ],
    [
      'a transplant of one plant is deleted for good',
      buildTransplantEntry(),
      'El borrado es definitivo.'
    ],
    [
      'a pricking out of several plants is deleted for all of them',
      buildPrickingOutEntry(),
      'Se borrará para las 2 plantas. Solo se borra la línea del cuaderno y no la podrás volver a anotar.'
    ],
    [
      'a pricking out of one plant cannot be recorded again',
      buildPrickingOutEntry({
        plantInstanceIds: [LOG_CROP_ID],
        cropsSnapshot: undefined
      }),
      'Solo se borra la línea del cuaderno y no la podrás volver a anotar.'
    ],
    [
      'a watering is deleted for good',
      buildWateringEntry(),
      'El borrado es definitivo.'
    ]
  ])('warns that %s', (_label, entry, warning) => {
    const { dialog } = renderDialog(buildLogEntryView(entry));

    expect(within(dialog).getByText(warning)).toBeInTheDocument();
  });

  it.each([
    [
      'an active plant stays marked as bought',
      namesWithHistory([LOG_RETIRED_CROP_ID]),
      PLANTS_STAY_BOUGHT
    ],
    [
      'an unknown plant stays marked as bought',
      namesWithHistory([LOG_CROP_ID], { beds: [] }),
      PLANTS_STAY_BOUGHT
    ],
    [
      'the planting of removed plants cannot be recorded again',
      namesWithHistory([LOG_CROP_ID, LOG_RETIRED_CROP_ID], { beds: [] }),
      'Solo se borra la línea del cuaderno y no la podrás volver a anotar.'
    ]
  ])('warns that %s', (_label, names, warning) => {
    const { dialog } = renderDialog(
      buildLogEntryView(buildSeedlingPlantingEntry(), names)
    );

    expect(within(dialog).getByText(warning)).toBeInTheDocument();
  });

  it('confirms and cancels', async () => {
    const { dialog, onConfirm, onCancel, user } = renderDialog(
      buildLogEntryView(buildWateringEntry())
    );

    await user.click(within(dialog).getByRole('button', { name: 'Borrar' }));
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await user.keyboard('{Escape}');

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith(false);
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('lets choose between only deleting and going back to pending', async () => {
    const { dialog, onConfirm, user } = renderDialog(
      buildLogEntryView(buildWateringEntry()),
      false,
      {
        status: DELETION_CHECKS.ready,
        reopenable: [buildCompletedReminder({ scheduledDate: '2026-12-08' })]
      }
    );
    expect(
      within(dialog).getByText(
        'Al anotarla se cerró el recordatorio de riego del 8 de diciembre. Elige si vuelve a estar pendiente.'
      )
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('button', { name: 'Solo borrar' })
    );
    expect(onConfirm).toHaveBeenLastCalledWith(false);

    await user.click(
      within(dialog).getByRole('button', {
        name: 'Borrar y volver a pendiente'
      })
    );
    expect(onConfirm).toHaveBeenLastCalledWith(true);
  });

  it('waits for the check before deleting', () => {
    const { dialog } = renderDialog(
      buildLogEntryView(buildWateringEntry()),
      false,
      { status: DELETION_CHECKS.checking }
    );

    expect(
      within(dialog).getByRole('button', { name: 'Borrar' })
    ).toBeDisabled();
    expect(within(dialog).getByText('Comprobando…')).toBeInTheDocument();
  });

  it('says what happens when the check failed and offers to repeat it', async () => {
    const retry = vi.fn();
    const { dialog, user } = renderDialog(
      buildLogEntryView(buildWateringEntry()),
      false,
      { status: DELETION_CHECKS.failed, error: new Error('offline'), retry }
    );
    expect(
      within(dialog).getByText(/^No hemos podido comprobar/)
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: 'Solo borrar' })
    ).toBeEnabled();

    await user.click(
      within(dialog).getByRole('button', { name: 'Reintentar' })
    );

    expect(retry).toHaveBeenCalledOnce();
  });

  it('blocks the dialog while deleting', async () => {
    const { dialog, onCancel, user } = renderDialog(
      buildLogEntryView(buildWateringEntry()),
      true
    );

    await user.keyboard('{Escape}');

    expect(
      within(dialog).getByRole('button', { name: 'Borrando…' })
    ).toBeDisabled();
    expect(
      within(dialog).getByRole('button', { name: 'Cancelar' })
    ).toBeDisabled();
    expect(onCancel).not.toHaveBeenCalled();
  });
});
