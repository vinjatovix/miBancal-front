import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { expect, it, vi } from 'vitest';

import RadioField from '../../../../src/shared/components/RadioField/RadioField';

const PLACES = [
  { value: 'bed', label: 'Todo el bancal' },
  { value: 'crop', label: 'Un cultivo' }
] as const;
const BLOCKED_PLACE = { value: 'hole', label: 'Un golpe' } as const;

it('groups the options, marks the chosen one and reports the change', async () => {
  const onChange = vi.fn();
  render(
    <RadioField
      label="¿Dónde?"
      value="bed"
      options={PLACES}
      onChange={onChange}
    />
  );
  const group = within(screen.getByRole('radiogroup', { name: '¿Dónde?' }));

  expect(group.getByRole('radio', { name: 'Todo el bancal' })).toBeChecked();
  await userEvent.click(group.getByRole('radio', { name: 'Un cultivo' }));

  expect(onChange).toHaveBeenCalledExactlyOnceWith('crop');
});

it('marks no option without a value', () => {
  render(
    <RadioField
      label="¿Dónde?"
      value={null}
      options={PLACES}
      onChange={vi.fn()}
    />
  );

  screen
    .getAllByRole('radio')
    .forEach((option) => expect(option).not.toBeChecked());
});

it('explains a disabled option and does not report it', async () => {
  const onChange = vi.fn();
  render(
    <RadioField
      label="¿Dónde?"
      value="bed"
      options={[
        PLACES[0],
        { ...PLACES[1], disabled: true, hint: 'El bancal está vacío' }
      ]}
      onChange={onChange}
    />
  );
  const crop = screen.getByRole('radio', { name: 'Un cultivo' });

  await userEvent.click(crop);

  expect(crop).toBeDisabled();
  expect(crop).toHaveAccessibleDescription('El bancal está vacío');
  expect(
    screen.getByRole('radio', { name: 'Todo el bancal' })
  ).not.toHaveAccessibleDescription();
  expect(onChange).not.toHaveBeenCalled();
});

it('describes the group with its hint', () => {
  render(
    <RadioField
      label="¿Dónde?"
      hint="Varios valores"
      value={null}
      options={PLACES}
      onChange={vi.fn()}
    />
  );

  expect(
    screen.getByRole('radiogroup', { name: '¿Dónde?' })
  ).toHaveAccessibleDescription('Varios valores');
});

it('keeps the texts of an option next to it and in its description', () => {
  render(
    <RadioField
      label="¿Dónde?"
      value="bed"
      options={[
        { ...PLACES[0], hint: 'Incluye los pasillos', notice: 'Se anotará' },
        { ...PLACES[1], notice: null }
      ]}
      onChange={vi.fn()}
    />
  );
  const bed = screen.getByRole('radio', { name: 'Todo el bancal' });
  const [bedNotice, cropNotice] = screen.getAllByRole('status');

  expect(bed).toHaveAccessibleDescription('Incluye los pasillos Se anotará');
  expect(bed.closest('div')).toContainElement(bedNotice);
  expect(cropNotice).toBeEmptyDOMElement();
  expect(
    screen.getByRole('radio', { name: 'Un cultivo' })
  ).not.toHaveAccessibleDescription();
});

it('has no place for notices without them', () => {
  render(
    <RadioField
      label="¿Dónde?"
      value="bed"
      options={PLACES}
      onChange={vi.fn()}
    />
  );

  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('takes the focus and keeps the chosen option while it is read-only', async () => {
  const onChange = vi.fn();
  render(
    <RadioField
      label="¿Dónde?"
      value="bed"
      options={[PLACES[0], PLACES[1], { ...BLOCKED_PLACE, disabled: true }]}
      onChange={onChange}
      readOnly
    />
  );
  const crop = screen.getByRole('radio', { name: 'Un cultivo' });

  await userEvent.click(crop);

  expect(crop).toHaveFocus();
  expect(crop).toHaveAttribute('aria-disabled', 'true');
  expect(crop).toBeEnabled();
  expect(crop).not.toBeChecked();
  expect(screen.getByRole('radio', { name: 'Todo el bancal' })).toBeChecked();
  expect(
    screen.getByRole('radio', { name: BLOCKED_PLACE.label })
  ).toBeDisabled();
  expect(onChange).not.toHaveBeenCalled();
});

it('announces the error and marks the group as invalid', () => {
  render(
    <RadioField
      label="¿Dónde?"
      hint="Solo uno"
      error="Elige un sitio"
      value={null}
      options={PLACES}
      onChange={vi.fn()}
    />
  );
  const group = screen.getByRole('radiogroup', { name: '¿Dónde?' });

  expect(screen.getByRole('alert')).toHaveTextContent('Elige un sitio');
  expect(group).toHaveAttribute('aria-invalid', 'true');
  expect(group).toHaveAccessibleDescription('Solo uno Elige un sitio');
});

it('is valid and announces nothing without an error', () => {
  render(
    <RadioField
      label="¿Dónde?"
      value={null}
      options={PLACES}
      onChange={vi.fn()}
    />
  );

  expect(screen.getByRole('radiogroup')).not.toHaveAttribute('aria-invalid');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('gives access to the first active option to move the focus', () => {
  const ref = createRef<HTMLInputElement>();
  render(
    <RadioField
      ref={ref}
      label="¿Dónde?"
      value={null}
      options={[{ ...BLOCKED_PLACE, disabled: true }, ...PLACES]}
      onChange={vi.fn()}
    />
  );

  act(() => ref.current?.focus());

  expect(screen.getByRole('radio', { name: 'Todo el bancal' })).toHaveFocus();
});

it.each([
  ['column', true],
  [undefined, false]
] as const)(
  'with the direction %s stacks the options: %s',
  (direction, isStacked) => {
    render(
      <RadioField
        label="¿Dónde?"
        direction={direction}
        value={null}
        options={PLACES}
        onChange={vi.fn()}
      />
    );
    const group = screen.getByRole('radiogroup');

    expect(group.classList.contains('app-radio-field--column')).toBe(isStacked);
  }
);
