import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { CropSeedlingControl } from '../../../../../src/components/beds/layout/CropDetailsCard/BoughtSeedlingFields';
import CropDetailsCard from '../../../../../src/components/beds/layout/CropDetailsCard/CropDetailsCard';
import {
  buildCropDetailsCardProps,
  buildFieldControl,
  buildFlagControl,
  buildSeedlingControl
} from '../../../../test-utils/cropDetailsCardProps';

const PLANTED_LABEL = 'Día en que se plantó';
const ESTIMATED_LABEL = 'La fecha de siembra es estimada';
const HOLE_BLOCK = 'Una semilla de un golpe no puede ser un plantón de vivero';
const LOT_NOTICE = 'Al aplicar se quitará el lote de semillas';
const MARKED = buildFlagControl({ isChecked: true });

function renderCard(
  seedling: Partial<CropSeedlingControl>,
  card: { readonly isSaving?: boolean } = {}
) {
  const control = buildSeedlingControl(seedling);
  render(
    <CropDetailsCard
      {...buildCropDetailsCardProps({ seedling: control, ...card })}
    />
  );
  return control;
}

const markBox = () =>
  screen.getByRole('checkbox', { name: 'Plantón de vivero' });
const estimatedBox = () =>
  screen.getByRole('checkbox', { name: ESTIMATED_LABEL });

describe('CropDetailsCard with a bought seedling', () => {
  it.each([
    ['without the mark', buildFlagControl()],
    ['with crops of both kinds', buildFlagControl({ isMixed: true })]
  ])('hides the data of the seedling %s', (_, mark) => {
    renderCard({ mark });

    expect(markBox()).not.toBeChecked();
    expect(screen.queryByLabelText(PLANTED_LABEL)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(ESTIMATED_LABEL)).not.toBeInTheDocument();
  });

  it('reports the mark, the day and the estimated date', async () => {
    const { mark, plantedDay, estimated } = renderCard({ mark: MARKED });
    expect(markBox()).toBeChecked();

    fireEvent.change(screen.getByLabelText(PLANTED_LABEL), {
      target: { value: '2026-12-04' }
    });
    await userEvent.click(estimatedBox());
    await userEvent.click(markBox());

    expect(plantedDay.onChange).toHaveBeenCalledExactlyOnceWith('2026-12-04');
    expect(estimated.onChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(mark.onChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('explains the intermediate mark', () => {
    renderCard({ mark: buildFlagControl({ isMixed: true }) });

    expect(markBox()).toBePartiallyChecked();
    expect(markBox()).toHaveAccessibleDescription('Varios valores');
  });

  it('explains several days and several estimated dates', () => {
    renderCard({
      mark: MARKED,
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
    [true, LOT_NOTICE],
    [false, '']
  ])('announces that the lot will be removed: %s', (removesLot, notice) => {
    renderCard({ mark: MARKED, removesLot });

    expect(screen.getByRole('status').textContent).toBe(notice);
  });

  it('blocks only the mark for a seed of a hole and exposes the reason', () => {
    renderCard({ blockReason: HOLE_BLOCK });

    expect(markBox()).toBeDisabled();
    expect(markBox()).toHaveAccessibleDescription(HOLE_BLOCK);
    expect(screen.getByText(HOLE_BLOCK)).toBeVisible();
    expect(screen.getByLabelText('Día de siembra')).toBeEnabled();
  });

  it('explains the block instead of the several values', () => {
    renderCard({
      mark: buildFlagControl({ isMixed: true }),
      blockReason: HOLE_BLOCK
    });

    expect(markBox()).toBePartiallyChecked();
    expect(markBox()).toHaveAccessibleDescription(HOLE_BLOCK);
  });

  it('explains the saving instead of the block', () => {
    renderCard({ blockReason: HOLE_BLOCK }, { isSaving: true });

    expect(markBox()).toHaveAccessibleDescription(
      'Espera a que se guarde el plano'
    );
  });

  it('locks every field of the seedling while the plan is saved', () => {
    renderCard({ mark: MARKED, removesLot: true }, { isSaving: true });
    expect(screen.queryByText(LOT_NOTICE)).not.toBeInTheDocument();

    for (const field of [
      markBox(),
      screen.getByLabelText(PLANTED_LABEL),
      estimatedBox()
    ]) {
      expect(field).toBeDisabled();
      expect(field).toHaveAccessibleDescription(
        'Espera a que se guarde el plano'
      );
    }
  });

  it('tells that a future day is a planned planting', () => {
    renderCard({
      mark: MARKED,
      plantedDay: buildFieldControl({ value: '2027-01-04' })
    });

    expect(screen.getByLabelText(PLANTED_LABEL)).toHaveAccessibleDescription(
      'Plantación prevista para el 4 de enero de 2027'
    );
  });

  it('shows the error of the day and moves the focus to it', () => {
    renderCard({
      mark: MARKED,
      plantedDay: buildFieldControl({
        error: { message: 'Elige el día en que se plantó', takesFocus: true }
      })
    });

    const day = screen.getByLabelText(PLANTED_LABEL);
    expect(day).toBeInvalid();
    expect(day).toHaveAccessibleDescription('Elige el día en que se plantó');
    expect(day).toHaveFocus();
  });
});
