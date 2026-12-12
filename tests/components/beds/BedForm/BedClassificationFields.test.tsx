import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import BedClassificationFields from '../../../../src/components/beds/BedForm/BedClassificationFields';

function renderFields(onChange = vi.fn()) {
  render(
    <BedClassificationFields
      idPrefix="bed"
      bedType=""
      environment=""
      onChange={onChange}
    />
  );
  return { user: userEvent.setup(), onChange };
}

function optionLabels(select: HTMLElement): readonly string[] {
  return within(select)
    .getAllByRole('option')
    .map((option) => option.textContent ?? '');
}

describe('BedClassificationFields', () => {
  it('groups both selectors under an accessible name', () => {
    renderFields();

    const group = screen.getByRole('group', {
      name: 'Tipo y entorno del bancal'
    });

    expect(within(group).getByLabelText('Tipo de bancal')).toBeInTheDocument();
    expect(within(group).getByLabelText('Entorno')).toBeInTheDocument();
  });

  it('offers every bed type plus not stated', () => {
    renderFields();

    expect(optionLabels(screen.getByLabelText('Tipo de bancal'))).toEqual([
      'Sin indicar',
      'En suelo',
      'Elevado',
      'Maceta o contenedor',
      'Semillero'
    ]);
  });

  it('offers every environment plus not stated', () => {
    renderFields();

    expect(optionLabels(screen.getByLabelText('Entorno'))).toEqual([
      'Sin indicar',
      'Exterior',
      'Invernadero',
      'Interior'
    ]);
  });

  it('reports the domain value of the chosen option', async () => {
    const { user, onChange } = renderFields();

    await user.selectOptions(
      screen.getByLabelText('Tipo de bancal'),
      'Semillero'
    );
    await user.selectOptions(screen.getByLabelText('Entorno'), 'Invernadero');

    expect(onChange).toHaveBeenNthCalledWith(1, 'bedType', 'seedbed');
    expect(onChange).toHaveBeenNthCalledWith(2, 'environment', 'greenhouse');
  });

  it('reports an empty value when not stated is chosen', async () => {
    const onChange = vi.fn();
    render(
      <BedClassificationFields
        idPrefix="bed"
        bedType="container"
        environment="indoor"
        onChange={onChange}
      />
    );

    await userEvent
      .setup()
      .selectOptions(screen.getByLabelText('Entorno'), 'Sin indicar');

    expect(onChange).toHaveBeenCalledWith('environment', '');
  });
});
