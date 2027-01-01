import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import CropDetailsCard, {
  type CropDetailsCardProps
} from '../../../../../src/components/beds/layout/CropDetailsCard/CropDetailsCard';
import { CROP_DETAILS_STATUSES } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import {
  buildSeedLot,
  seedLotId
} from '../../../../fixtures/seedLots/buildSeedLot';
import {
  buildCropDetailsCardProps,
  buildFieldControl,
  buildSeedLotControl
} from '../../../../test-utils/cropDetailsCardProps';
import {
  ORIGIN_NAMES,
  originOption
} from '../../../../test-utils/cropOriginField';
import {
  expectReadOnly,
  LOADING_LOCK,
  SAVING_LOCK
} from '../../../../test-utils/cropFieldLocks';

const VARIETY_ERROR = 'La variedad admite 100 caracteres como máximo';
const NOTES_ERROR = 'Las notas admiten 1000 caracteres como máximo';
const BLOCKED = 'Elige cultivos de la misma planta para cambiar el lote';

function renderCard(overrides: Partial<CropDetailsCardProps> = {}) {
  const props = buildCropDetailsCardProps(overrides);
  const { rerender } = render(<CropDetailsCard {...props} />);
  return {
    props,
    update: (next: Partial<CropDetailsCardProps>) =>
      rerender(<CropDetailsCard {...props} {...next} />)
  };
}

const lotField = () =>
  screen.getByRole('combobox', { name: 'Lote de semillas' });
const varietyField = () => screen.getByRole('textbox', { name: 'Variedad' });
const notesField = () => screen.getByRole('textbox', { name: 'Notas' });

describe('CropDetailsCard with the seed lot, the variety and the notes', () => {
  it('shows the fields after the day: origin, lot, variety and notes', async () => {
    renderCard();
    screen.getByLabelText('Día de siembra').focus();

    for (const field of [
      originOption(ORIGIN_NAMES.other),
      lotField(),
      varietyField(),
      notesField()
    ]) {
      await userEvent.tab();
      expect(field).toHaveFocus();
    }
  });

  it('shows the values and reports the new ones', () => {
    const { props } = renderCard({
      variety: buildFieldControl({ value: 'Raf' }),
      notes: buildFieldControl({ value: 'Junto al muro' })
    });
    expect(varietyField()).toHaveValue('Raf');
    expect(notesField()).toHaveValue('Junto al muro');

    fireEvent.change(varietyField(), { target: { value: 'Rosa' } });
    fireEvent.change(notesField(), { target: { value: '' } });

    expect(props.variety.onChange).toHaveBeenCalledExactlyOnceWith('Rosa');
    expect(props.notes.onChange).toHaveBeenCalledExactlyOnceWith('');
  });

  it('explains each field with several values', () => {
    renderCard({
      seedLot: buildSeedLotControl({ isMixed: true }),
      variety: buildFieldControl({ isMixed: true }),
      notes: buildFieldControl({ isMixed: true })
    });

    expect(lotField()).toHaveDisplayValue('Varios valores');
    for (const field of [varietyField(), notesField()]) {
      expect(field).toHaveValue('');
      expect(field).toHaveAccessibleDescription('Varios valores');
    }
  });

  it('shows the variety of each seed lot', () => {
    renderCard({
      seedLot: buildSeedLotControl({
        lots: [
          buildSeedLot({ id: seedLotId(1), variety: 'Raf' }),
          buildSeedLot({ id: seedLotId(2), variety: 'Rosa de Barbastro' })
        ]
      })
    });

    expect(screen.getByRole('option', { name: /^Raf · / })).toBeEnabled();
    expect(
      screen.getByRole('option', { name: /^Rosa de Barbastro · / })
    ).toBeEnabled();
  });

  it('blocks only the seed lot and exposes the reason', () => {
    renderCard({
      seedLot: buildSeedLotControl({ blockReason: BLOCKED, lots: undefined })
    });

    expect(screen.getByText(BLOCKED)).toBeVisible();
    expect(lotField()).toBeDisabled();
    expect(lotField()).toHaveDisplayValue('Sin lote');
    expect(lotField()).toHaveAccessibleDescription(BLOCKED);
    expect(varietyField()).toBeEnabled();
    expect(notesField()).toBeEnabled();
  });

  it.each([false, true])(
    'does not call a blocked lot unavailable before its list arrives, failed: %s',
    (hasLotsError) => {
      renderCard({
        seedLot: buildSeedLotControl({
          value: seedLotId(1),
          blockReason: BLOCKED,
          lots: undefined,
          hasLotsError
        })
      });

      expect(lotField()).toHaveDisplayValue('');
      expect(lotField()).toHaveAccessibleDescription(BLOCKED);
      expect(
        screen.queryByRole('button', { name: 'Reintentar' })
      ).not.toBeInTheDocument();
    }
  );

  it.each<
    [
      string,
      Partial<CropDetailsCardProps>,
      string,
      (field: HTMLElement) => void
    ]
  >([
    [
      'the details load',
      { status: CROP_DETAILS_STATUSES.loading },
      LOADING_LOCK.reason,
      (field) => expect(field).toBeDisabled()
    ],
    [
      'the plan is saved',
      { planLock: SAVING_LOCK },
      SAVING_LOCK.reason,
      expectReadOnly
    ]
  ])('blocks every field while %s', (_, state, reason, expectBlocked) => {
    renderCard({ ...state, notes: buildFieldControl({ isMixed: true }) });

    for (const field of [lotField(), varietyField(), notesField()]) {
      expectBlocked(field);
      expect(field).toHaveAccessibleDescription(reason);
    }
  });

  it('shows each length error and moves the focus only to the first one', () => {
    renderCard({
      variety: buildFieldControl({
        error: { message: VARIETY_ERROR, takesFocus: true }
      }),
      notes: buildFieldControl({
        error: { message: NOTES_ERROR, takesFocus: false }
      })
    });

    expect(varietyField()).toBeInvalid();
    expect(varietyField()).toHaveAccessibleDescription(VARIETY_ERROR);
    expect(varietyField()).toHaveFocus();
    expect(notesField()).toBeInvalid();
    expect(notesField()).toHaveAccessibleDescription(NOTES_ERROR);
  });

  it('keeps the focus in a corrected field while another one has an error', () => {
    const notes = buildFieldControl({
      error: { message: NOTES_ERROR, takesFocus: false }
    });
    const { update } = renderCard({
      variety: buildFieldControl({
        error: { message: VARIETY_ERROR, takesFocus: true }
      }),
      notes
    });

    update({ variety: buildFieldControl({ value: 'Raf' }), notes });

    expect(varietyField()).toBeValid();
    expect(varietyField()).toHaveFocus();
    expect(notesField()).toBeInvalid();
  });
});
