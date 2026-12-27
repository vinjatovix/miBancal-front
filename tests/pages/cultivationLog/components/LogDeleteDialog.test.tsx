import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import LogDeleteDialog from '../../../../src/pages/cultivationLog/components/LogDeleteDialog/LogDeleteDialog';
import type { LogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import {
  buildBedHarvestEntry,
  buildHarvestEntry,
  buildWateringEntry
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogEntryView } from '../../../fixtures/cultivationLog/buildLogEntryView';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

const TODAY = '2026-12-09';

function renderDialog(view: LogEntryView, isDeleting = false) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  renderWithProviders(
    <LogDeleteDialog
      view={view}
      today={TODAY}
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

  it('confirms and cancels', async () => {
    const { dialog, onConfirm, onCancel, user } = renderDialog(
      buildLogEntryView(buildWateringEntry())
    );

    await user.click(within(dialog).getByRole('button', { name: 'Borrar' }));
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await user.keyboard('{Escape}');

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(2);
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
