import '@testing-library/jest-dom/vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { PlantThermalSubsection } from '../../../../../src/pages/plants/components/PlantForm/PlantThermalSubsection';
import type { PlantFormState } from '../../../../../src/pages/plants/components/PlantForm/types';
import { initialPlantFormState } from '../../../../../src/pages/plants/components/PlantForm/utils/plantFormStateMappers';

const SWITCH_NAME = 'Esta planta tiene necesidades de calor registradas';

function Harness({
  thermalEnabled = true,
  errors = {}
}: {
  readonly thermalEnabled?: boolean;
  readonly errors?: Record<string, string>;
}) {
  const [values, setValues] = useState<PlantFormState>({
    ...initialPlantFormState(),
    thermalEnabled
  });
  return (
    <PlantThermalSubsection
      values={values}
      errors={errors}
      onChange={<K extends keyof PlantFormState>(
        field: K,
        value: PlantFormState[K]
      ) => setValues((prev) => ({ ...prev, [field]: value }))}
    />
  );
}

function milestoneGroup(n: number) {
  return screen.getByRole('group', { name: `Hito ${n}` });
}

function phaseOptions(n: number) {
  return within(
    within(milestoneGroup(n)).getByRole('combobox', { name: 'Fase' })
  )
    .getAllByRole('option')
    .map((option) => option.textContent);
}

describe('PlantThermalSubsection', () => {
  it('shows only the switch while it is off', () => {
    render(<Harness thermalEnabled={false} />);

    expect(screen.getByRole('switch', { name: SWITCH_NAME })).not.toBeChecked();
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
  });

  it('shows the temperatures and a first milestone when it is on', () => {
    render(<Harness />);

    expect(
      screen.getByRole('spinbutton', { name: 'Temperatura base (°C)' })
    ).toBeRequired();
    expect(
      screen.getByRole('spinbutton', { name: 'Temperatura máxima útil (°C)' })
    ).toBeInTheDocument();
    const group = milestoneGroup(1);
    expect(
      within(group).getByRole('combobox', { name: 'Fase' })
    ).toBeInTheDocument();
    expect(
      within(group).getByRole('combobox', { name: 'Contado desde' })
    ).toBeInTheDocument();
    expect(
      within(group).getByRole('spinbutton', { name: 'Grados-día (°C·día)' })
    ).toBeInTheDocument();
    expect(
      within(group).getByRole('textbox', { name: 'Descripción' })
    ).toBeInTheDocument();
    expect(
      within(group).getByRole('checkbox', { name: 'Aproximado' })
    ).toBeInTheDocument();
  });

  it('adds milestones with free phases up to three', async () => {
    render(<Harness />);
    const add = screen.getByRole('button', { name: 'Añadir hito' });

    await userEvent.click(add);
    await userEvent.click(add);

    expect(phaseOptions(1)).toEqual(['Cosecha']);
    expect(phaseOptions(2)).toEqual(['Floración']);
    expect(phaseOptions(3)).toEqual(['Madurez']);
    expect(add).toBeDisabled();
  });

  it('offers the current phase and the free ones', async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole('button', { name: 'Añadir hito' }));

    expect(phaseOptions(1)).toEqual(['Cosecha', 'Madurez']);
    expect(phaseOptions(2)).toEqual(['Floración', 'Madurez']);
  });

  it('cannot remove the only milestone', async () => {
    render(<Harness />);

    expect(
      screen.getByRole('button', { name: 'Quitar hito 1' })
    ).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Añadir hito' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Quitar hito 1' })
    );

    expect(screen.getAllByRole('group', { name: /^Hito/ })).toHaveLength(1);
  });

  it('adds and removes sources', async () => {
    render(<Harness />);
    const sources = screen.getByRole('group', { name: 'Fuentes' });

    await userEvent.click(
      within(sources).getByRole('button', { name: 'Añadir fuente' })
    );
    await userEvent.type(
      within(sources).getByRole('textbox', { name: 'Fuente 1' }),
      'Cita'
    );
    expect(within(sources).getByDisplayValue('Cita')).toBeInTheDocument();

    await userEvent.click(
      within(sources).getByRole('button', { name: 'Quitar fuente 1' })
    );
    expect(
      within(sources).queryByRole('textbox', { name: 'Fuente 1' })
    ).not.toBeInTheDocument();
  });

  it('links field errors and shows list errors above their group', () => {
    render(
      <Harness
        errors={{
          thermalBase: 'Base inválida',
          thermalMilestone_0_gdd: 'Grados-día inválidos',
          thermalMilestones: 'Entre 1 y 3 hitos',
          thermalSources: 'Como mucho 200'
        }}
      />
    );

    const base = screen.getByRole('spinbutton', {
      name: 'Temperatura base (°C)'
    });
    expect(base).toHaveAttribute('aria-invalid', 'true');
    expect(base).toHaveAccessibleDescription('Base inválida');
    expect(
      within(milestoneGroup(1)).getByRole('spinbutton', {
        name: 'Grados-día (°C·día)'
      })
    ).toHaveAccessibleDescription('Grados-día inválidos');
    const alerts = screen.getAllByRole('alert').map((a) => a.textContent);
    expect(alerts).toContain('Entre 1 y 3 hitos');
    expect(alerts).toContain('Como mucho 200');
  });

  it('keeps the values when switched off and on again', async () => {
    render(<Harness />);
    await userEvent.type(
      screen.getByRole('spinbutton', { name: 'Temperatura base (°C)' }),
      '10'
    );
    const toggle = screen.getByRole('switch', { name: SWITCH_NAME });

    await userEvent.click(toggle);
    await userEvent.click(toggle);

    expect(
      screen.getByRole('spinbutton', { name: 'Temperatura base (°C)' })
    ).toHaveValue(10);
  });
});
