import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import CropDayField from '../../../../../src/components/beds/layout/CropDayField/CropDayField';

const LABEL = 'Día de siembra';
const TODAY = '2026-12-25';

function renderDay(
  day: string,
  error?: string,
  extra: { hint?: string; disabled?: boolean } = {}
) {
  const onChange = vi.fn();
  render(
    <CropDayField
      label={LABEL}
      day={day}
      today={TODAY}
      plannedNotice={(plannedDay) => `Prevista para el ${plannedDay}`}
      error={error}
      onChange={onChange}
      {...extra}
    />
  );
  return { input: screen.getByLabelText(LABEL), onChange };
}

describe('CropDayField', () => {
  it('shows the day under its label', () => {
    const { input } = renderDay('2026-12-04');

    expect(input).toHaveValue('2026-12-04');
  });

  it('reports a new day', () => {
    const { input, onChange } = renderDay('2026-12-04');

    fireEvent.change(input, { target: { value: '2026-12-05' } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith('2026-12-05');
  });

  it.each([
    ['of this year', '2026-12-26', 'Prevista para el 26 de diciembre'],
    ['of another year', '2027-01-04', 'Prevista para el 4 de enero de 2027']
  ])('describes a future day %s as planned', (_label, day, notice) => {
    const { input } = renderDay(day);

    expect(screen.getByText(notice)).toBeVisible();
    expect(input).toHaveAccessibleDescription(notice);
  });

  it.each([
    ['today', TODAY],
    ['a past day', '2026-12-04'],
    ['an empty field', ''],
    ['a future day that does not exist', '2027-02-30']
  ])('shows no planned notice for %s', (_label, day) => {
    const { input } = renderDay(day);

    expect(screen.queryByText(/^Prevista/)).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('announces the error and describes the input with it', () => {
    const { input } = renderDay('', 'Elige el día');

    expect(screen.getByRole('alert')).toHaveTextContent('Elige el día');
    expect(input).toHaveAccessibleDescription('Elige el día');
    expect(input).toBeInvalid();
  });

  it.each([
    ['an empty field', ''],
    ['a future day', '2027-01-04']
  ])('describes the blocked input with its reason for %s', (_label, day) => {
    const { input } = renderDay(day, undefined, {
      hint: 'Espera',
      disabled: true
    });

    expect(input).toBeDisabled();
    expect(screen.getByText('Espera')).toBeVisible();
    expect(input).toHaveAccessibleDescription('Espera');
  });

  it('keeps the planned notice of a blocked input without a reason', () => {
    const { input } = renderDay('2027-01-04', undefined, { disabled: true });

    expect(input).toHaveAccessibleDescription(
      'Prevista para el 4 de enero de 2027'
    );
  });
});
