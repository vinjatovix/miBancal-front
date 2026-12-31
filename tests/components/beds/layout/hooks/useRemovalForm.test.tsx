import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import CropEndDayField from '../../../../../src/components/beds/layout/CropEndDayField';
import { useRemovalForm } from '../../../../../src/components/beds/layout/hooks/useRemovalForm';
import RadioField from '../../../../../src/shared/components/RadioField/RadioField';
import {
  CROP_END_REASONS,
  type CropEndReason
} from '../../../../../src/types/PlantInstance/PlantInstance';
import type { ConfirmedCropRemoval } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import '../../../../../src/i18n/messages/beds';

const ENTRY_DAY = '2026-12-01';
const TODAY = '2026-12-06';
const DAY_LABEL = 'Día';
const CONFIRM = 'Confirmar';
const REASONS = [
  CROP_END_REASONS.harvested,
  CROP_END_REASONS.dead,
  CROP_END_REASONS.notGerminated
] satisfies readonly CropEndReason[];

interface RemovalFormHarnessProps {
  readonly onConfirm: (removal: ConfirmedCropRemoval) => void;
}

function RemovalFormHarness({ onConfirm }: RemovalFormHarnessProps) {
  const form = useRemovalForm<(typeof REASONS)[number]>({
    limits: { minEndDay: ENTRY_DAY, maxEndDay: TODAY },
    proposedReason: null,
    onConfirm
  });
  return (
    <>
      <RadioField
        label="Motivo"
        options={REASONS.map((value) => ({ value, label: value }))}
        {...form.reasonField}
      />
      <CropEndDayField label={DAY_LABEL} {...form.dayField} />
      <button type="button" onClick={form.confirm}>
        {CONFIRM}
      </button>
    </>
  );
}

function renderForm() {
  const onConfirm = vi.fn();
  render(<RemovalFormHarness onConfirm={onConfirm} />);
  return onConfirm;
}

function choose(reason: string): void {
  fireEvent.click(screen.getByRole('radio', { name: reason }));
}

function setDay(value: string): void {
  fireEvent.change(screen.getByLabelText(DAY_LABEL), { target: { value } });
}

function confirm(): void {
  act(() => screen.getByRole('button', { name: CONFIRM }).click());
}

describe('useRemovalForm', () => {
  it('asks for a reason and focuses it', () => {
    const onConfirm = renderForm();

    confirm();

    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Elige un motivo');
    expect(
      screen.getByRole('radio', { name: CROP_END_REASONS.harvested })
    ).toHaveFocus();
  });

  it.each(['2026-11-30', '2026-12-07', ''])(
    'refuses the day "%s" and focuses it',
    (day) => {
      const onConfirm = renderForm();
      choose(CROP_END_REASONS.dead);
      setDay(day);

      confirm();

      expect(onConfirm).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Elige un día entre el 01 dic 2026 y hoy'
      );
      expect(screen.getByLabelText(DAY_LABEL)).toHaveFocus();
    }
  );

  it.each([ENTRY_DAY, TODAY])('confirms the reason with the day %s', (day) => {
    const onConfirm = renderForm();
    choose(CROP_END_REASONS.dead);
    setDay(day);

    confirm();

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({
      reason: CROP_END_REASONS.dead,
      endedAt: day
    });
  });

  it('confirms a reason without a day whatever the day was', () => {
    const onConfirm = renderForm();
    choose(CROP_END_REASONS.dead);
    setDay('');
    confirm();
    expect(screen.getByRole('alert')).toBeInTheDocument();

    choose(CROP_END_REASONS.notGerminated);
    confirm();

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({
      reason: CROP_END_REASONS.notGerminated
    });
  });

  it('proposes today', () => {
    renderForm();

    expect(screen.getByLabelText(DAY_LABEL)).toHaveValue(TODAY);
  });

  it('clears each error when its field changes', () => {
    renderForm();
    setDay('');
    confirm();
    expect(screen.getAllByRole('alert')).toHaveLength(2);

    choose(CROP_END_REASONS.dead);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    setDay(TODAY);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
