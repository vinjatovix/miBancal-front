import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import SelectField from '../../../../src/shared/components/SelectField/SelectField';

const OPTIONS = [
  { value: 'north', label: 'Bancal norte' },
  { value: 'south', label: 'Bancal sur' }
];

function renderField(props: Partial<ComponentProps<typeof SelectField>> = {}) {
  const onChange = vi.fn();
  render(
    <SelectField
      label="Bancal"
      value=""
      placeholder="Elige una opción"
      options={OPTIONS}
      onChange={onChange}
      {...props}
    />
  );
  return { select: screen.getByRole('combobox', { name: 'Bancal' }), onChange };
}

describe('SelectField', () => {
  it('reports the chosen value', async () => {
    const { select, onChange } = renderField();

    await userEvent.selectOptions(select, 'Bancal sur');

    expect(onChange).toHaveBeenCalledExactlyOnceWith('south');
  });

  it('marks the select as invalid and describes it with the hint and the error', () => {
    const { select } = renderField({ hint: 'Uno solo', error: 'Falta elegir' });

    expect(select).toBeInvalid();
    expect(select).toHaveAccessibleDescription('Uno solo Falta elegir');
    expect(screen.getByRole('alert')).toHaveTextContent('Falta elegir');
  });

  it('offers grouped options and what goes below the field', () => {
    renderField({
      options: undefined,
      children: (
        <optgroup label="Activos">
          <option value="tomato">Tomate</option>
        </optgroup>
      ),
      footer: <button type="button">Reintentar</button>
    });

    expect(screen.getByRole('group', { name: 'Activos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeVisible();
  });

  it('can be blocked', () => {
    expect(renderField({ disabled: true }).select).toBeDisabled();
  });
});
