import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import CropDetailsCard from '../../../../../src/components/beds/layout/CropDetailsCard/CropDetailsCard';
import type { CropOriginControl } from '../../../../../src/components/beds/layout/CropOriginFields/CropOriginFields';
import { CROP_ORIGINS } from '../../../../../src/shared/utils/cropOrigin';
import {
  buildCropDetailsCardProps,
  buildFieldControl,
  buildFlagControl,
  buildOriginControl
} from '../../../../test-utils/cropDetailsCardProps';
import {
  chooseOrigin,
  expectSeveralOrigins,
  ORIGIN_NAMES,
  ORIGIN_NOTICES,
  ORIGIN_TEXTS,
  originOption,
  originQuestion
} from '../../../../test-utils/cropOriginField';
import {
  expectReadOnly,
  SAVING_LOCK
} from '../../../../test-utils/cropFieldLocks';

const PLANTED_LABEL = 'Día en que se plantó';
const ESTIMATED_LABEL = 'La fecha de siembra es estimada';
const HOLE_BLOCK = ORIGIN_TEXTS.blockedHole;
const ARRIVAL_BLOCK = ORIGIN_TEXTS.blockedArrival;
const LOT_NOTICE = ORIGIN_TEXTS.removesLot;
const MARKED = { value: CROP_ORIGINS.boughtSeedling };
const SEVERAL = { value: null, hint: 'Varios valores' };

function renderCard(
  origin: Partial<CropOriginControl>,
  card: { readonly planLock?: typeof SAVING_LOCK } = {}
) {
  const control = buildOriginControl(origin);
  render(
    <CropDetailsCard
      {...buildCropDetailsCardProps({ origin: control, ...card })}
    />
  );
  return control;
}

const markBox = () => originOption(ORIGIN_NAMES.boughtSeedling);
const estimatedBox = () =>
  screen.getByRole('checkbox', { name: ESTIMATED_LABEL });

describe('CropDetailsCard with a bought seedling', () => {
  it.each([
    ['with another origin', {}],
    ['with crops of both kinds', SEVERAL]
  ])('hides the data of the seedling %s', (_, origin) => {
    renderCard(origin);

    expect(markBox()).not.toBeChecked();
    expect(screen.queryByLabelText(PLANTED_LABEL)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(ESTIMATED_LABEL)).not.toBeInTheDocument();
  });

  it('reports the origin, the day and the estimated date', async () => {
    const { onChange, plantedDay, estimated } = renderCard(MARKED);
    expect(markBox()).toBeChecked();

    fireEvent.change(screen.getByLabelText(PLANTED_LABEL), {
      target: { value: '2026-12-04' }
    });
    await userEvent.click(estimatedBox());
    await chooseOrigin(userEvent.setup(), ORIGIN_NAMES.other);

    expect(plantedDay.onChange).toHaveBeenCalledExactlyOnceWith('2026-12-04');
    expect(estimated.onChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(CROP_ORIGINS.other);
  });

  it('explains several origins', () => {
    renderCard(SEVERAL);

    expectSeveralOrigins();
  });

  it('explains several days and several estimated dates', () => {
    renderCard({
      ...MARKED,
      plantedDay: buildFieldControl({ isMixed: true }),
      estimated: buildFlagControl({ isMixed: true })
    });

    expect(screen.getByLabelText(PLANTED_LABEL)).toHaveAccessibleDescription(
      'Varios valores'
    );
    expect(estimatedBox()).toBePartiallyChecked();
    expect(estimatedBox()).toHaveAccessibleDescription('Varios valores');
  });

  it.each([
    [{ boughtSeedling: [ORIGIN_NOTICES.removesLot] }, LOT_NOTICE],
    [{}, '']
  ])('announces that the lot will be removed: %j', (notices, notice) => {
    renderCard({ ...MARKED, notices });

    expect(
      screen
        .queryAllByRole('status')
        .map(({ textContent }) => textContent)
        .join('')
    ).toBe(notice);
  });

  it('blocks only the seedling for a seed of a hole and exposes the reason', () => {
    renderCard({ optionBlocks: { boughtSeedling: HOLE_BLOCK } });

    expect(markBox()).toBeDisabled();
    expect(markBox()).toHaveAccessibleDescription(HOLE_BLOCK);
    expect(screen.getByText(HOLE_BLOCK)).toBeVisible();
    expect(screen.getByLabelText('Día de siembra')).toBeEnabled();
  });

  it('explains the block instead of the several values', () => {
    renderCard({ ...SEVERAL, blockReason: ARRIVAL_BLOCK });

    expect(markBox()).not.toBeChecked();
    expect(originQuestion()).toHaveAccessibleDescription(ARRIVAL_BLOCK);
  });

  it('explains the saving instead of the block', () => {
    renderCard({ blockReason: ARRIVAL_BLOCK }, { planLock: SAVING_LOCK });

    expect(originQuestion()).toHaveAccessibleDescription(
      'Espera a que se guarde el plano'
    );
  });

  it('locks every field of the seedling while the plan is saved', () => {
    renderCard(
      { ...MARKED, notices: { boughtSeedling: [ORIGIN_NOTICES.removesLot] } },
      { planLock: SAVING_LOCK }
    );
    expect(screen.queryByText(LOT_NOTICE)).not.toBeInTheDocument();

    expectReadOnly(markBox());
    for (const field of [
      originQuestion(),
      screen.getByLabelText(PLANTED_LABEL),
      estimatedBox()
    ]) {
      expect(field).toHaveAccessibleDescription(
        'Espera a que se guarde el plano'
      );
    }
    expectReadOnly(screen.getByLabelText(PLANTED_LABEL));
    expectReadOnly(estimatedBox());
  });

  it('tells that a future day is a planned planting', () => {
    renderCard({
      ...MARKED,
      plantedDay: buildFieldControl({ value: '2027-01-04' })
    });

    expect(screen.getByLabelText(PLANTED_LABEL)).toHaveAccessibleDescription(
      'Plantación prevista para el 4 de enero de 2027'
    );
  });

  it('shows the error of the day and moves the focus to it', () => {
    renderCard({
      ...MARKED,
      plantedDay: buildFieldControl({
        error: { message: 'Elige el día en que se plantó', takesFocus: true }
      })
    });

    const day = screen.getByLabelText(PLANTED_LABEL);
    expect(day).toBeInvalid();
    expect(day).toHaveAccessibleDescription('Elige el día en que se plantó');
    expect(day).toHaveFocus();
  });

  it('offers to undo next to the nursery with an error', () => {
    renderCard({
      ...MARKED,
      nursery: buildFieldControl({
        error: { message: 'Demasiado largo', takesFocus: false }
      })
    });

    const undo = screen.getByRole('button', {
      name: 'Deshacer los datos del cultivo'
    });
    const nursery = screen.getByRole('textbox', { name: 'Vivero' });
    expect(nursery.closest('.crop-details-card__field')).toContainElement(undo);
  });
});
