import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';

import { PlantThermalSection } from '../../../../../src/pages/plants/PlantDetail/components/PlantThermalSection';
import type {
  PlantThermal,
  ThermalMilestoneName
} from '../../../../../src/types/Plants/PlantThermal';
import { buildPlantWithThermal } from '../../../../fixtures/plants/buildPlant';

function thermalOf(overrides: Partial<PlantThermal> = {}): PlantThermal {
  const thermal = buildPlantWithThermal(overrides).phenology.thermal;
  if (!thermal) throw new Error('missing thermal fixture');
  return thermal;
}

function definitionFor(term: string): HTMLElement | null {
  const dt = screen.queryByText(term, { selector: 'dt' });
  return dt?.nextElementSibling as HTMLElement | null;
}

describe('PlantThermalSection', () => {
  it('shows the title, the explanation and the base temperature', () => {
    render(<PlantThermalSection thermal={thermalOf()} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Necesidades de calor' })
    ).toBeInTheDocument();
    expect(screen.getByText(/Los grados-día suman/)).toBeInTheDocument();
    expect(definitionFor('Temperatura base')).toHaveTextContent('10 °C');
  });

  it('shows the upper cutoff only when it exists', () => {
    const { rerender } = render(
      <PlantThermalSection thermal={thermalOf({ upperCutoff: 30 })} />
    );

    expect(definitionFor('Temperatura máxima útil')).toHaveTextContent('30 °C');

    rerender(<PlantThermalSection thermal={thermalOf()} />);

    expect(
      screen.queryByText('Temperatura máxima útil')
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole('definition')).toHaveLength(1);
  });

  it('lists the milestones in their stored order', () => {
    render(
      <PlantThermalSection
        thermal={thermalOf({
          milestones: [
            { milestone: 'harvest', targetGdd: 1200, fromEvent: 'transplant' },
            { milestone: 'flowering', targetGdd: 650.5, fromEvent: 'sowing' }
          ]
        })}
      />
    );

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent(
      'Cosecha: 1.200 °C·día desde el trasplante'
    );
    expect(items[1]).toHaveTextContent(
      'Floración: 650,5 °C·día desde la siembra'
    );
  });

  it('marks approximate milestones and shows their description', () => {
    render(
      <PlantThermalSection
        thermal={thermalOf({
          milestones: [
            {
              milestone: 'maturity',
              targetGdd: 900,
              fromEvent: 'sowing',
              approximate: true,
              description: 'Variedad de ciclo medio'
            }
          ]
        })}
      />
    );

    expect(screen.getByText('aproximado')).toBeInTheDocument();
    expect(screen.getByText('Variedad de ciclo medio')).toBeInTheDocument();
  });

  it('folds the sources in a closed disclosure with their count', () => {
    const { container } = render(
      <PlantThermalSection
        thermal={thermalOf({ sources: ['Cita A', 'Cita B'] })}
      />
    );

    const details = container.querySelector('details');
    expect(details).not.toHaveAttribute('open');
    expect(screen.getByText('Fuentes (2)')).toBeInTheDocument();
  });

  it('does not render a disclosure without sources', () => {
    const { container } = render(<PlantThermalSection thermal={thermalOf()} />);

    expect(container.querySelector('details')).not.toBeInTheDocument();
  });

  it('renders nothing without a thermal profile', () => {
    const { container } = render(<PlantThermalSection />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the received value for an unknown milestone', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    render(
      <PlantThermalSection
        thermal={thermalOf({
          milestones: [
            {
              milestone: 'ripening' as ThermalMilestoneName,
              targetGdd: 300,
              fromEvent: 'sowing'
            }
          ]
        })}
      />
    );

    expect(screen.getByRole('listitem')).toHaveTextContent(
      'ripening: 300 °C·día desde la siembra'
    );
    expect(warn).toHaveBeenCalledWith(
      'Missing translation: plant.thermal.milestoneValues.ripening'
    );
    warn.mockRestore();
  });
});
