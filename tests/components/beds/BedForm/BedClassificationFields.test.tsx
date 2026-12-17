import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import BedClassificationFields from '../../../../src/components/beds/BedForm/BedClassificationFields';
import BedEnvironmentField from '../../../../src/components/beds/BedForm/BedEnvironmentField';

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

  it('shows the environment error on the environment selector', () => {
    render(
      <BedClassificationFields
        idPrefix="bed"
        bedType=""
        environment="outdoor"
        environmentError="bed.form.errors.environment_in_greenhouse"
        onChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Entorno')).toHaveAttribute(
      'aria-invalid',
      'true'
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'El bancal está dentro de un invernadero, así que su entorno solo puede ser invernadero. Muévelo fuera para cambiarlo.'
    );
  });
});

describe('BedEnvironmentField', () => {
  it('starts at not stated and offers every environment', () => {
    render(<BedEnvironmentField idPrefix="bed" value="" onChange={vi.fn()} />);

    const select = screen.getByLabelText('Entorno');

    expect(select).toHaveDisplayValue('Sin indicar');
    expect(optionLabels(select)).toEqual([
      'Sin indicar',
      'Exterior',
      'Invernadero',
      'Interior'
    ]);
  });

  it('reports the indoor environment when it is chosen', async () => {
    const onChange = vi.fn();
    render(<BedEnvironmentField idPrefix="bed" value="" onChange={onChange} />);

    await userEvent
      .setup()
      .selectOptions(screen.getByLabelText('Entorno'), 'Interior');

    expect(onChange).toHaveBeenCalledWith('indoor');
  });
});
