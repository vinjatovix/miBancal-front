import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { AnomalyRiskSeasonSection } from '../../../../../src/pages/anomalies/AnomalyDetail/components/AnomalyRiskSeasonSection';
import {
  buildDisorderWithoutSeason,
  buildMildiuDeLaVid,
  buildPestWithRiskSeason
} from '../../../../fixtures/anomalies/anomaliesFixture';
import { buildAnomaly } from '../../../../fixtures/anomalies/buildAnomaly';

describe('AnomalyRiskSeasonSection', () => {
  it('renders nothing when anomaly has no risk season', () => {
    const anomaly = buildAnomaly({ riskSeason: undefined });

    const { container } = render(
      <AnomalyRiskSeasonSection anomaly={anomaly} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when anomaly category is disorder even if risk season is provided', () => {
    const anomaly = buildDisorderWithoutSeason({
      riskSeason: {
        months: [5, 6],
        meanTemperature: { min: 15 }
      }
    });

    const { container } = render(
      <AnomalyRiskSeasonSection anomaly={anomaly} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders risk season section with title and hemisphere toggle for pests', () => {
    const anomaly = buildPestWithRiskSeason();

    render(<AnomalyRiskSeasonSection anomaly={anomaly} />);

    expect(
      screen.getByRole('heading', { name: 'Temporada de riesgo' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Norte' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sur' })).toBeInTheDocument();
  });

  it('displays mean temperature range for pest with both bounds', () => {
    const anomaly = buildPestWithRiskSeason({
      riskSeason: {
        months: [5, 6, 7],
        meanTemperature: { min: 15, max: 35 }
      }
    });

    render(<AnomalyRiskSeasonSection anomaly={anomaly} />);

    expect(screen.getByText('entre 15 y 35 °C')).toBeInTheDocument();
  });

  it('switches displayed months when toggling hemisphere to south', async () => {
    const user = userEvent.setup();
    const anomaly = buildPestWithRiskSeason({
      riskSeason: {
        months: [5],
        meanTemperature: { min: 15 }
      }
    });
    const { container } = render(
      <AnomalyRiskSeasonSection anomaly={anomaly} />
    );

    await user.click(screen.getByRole('button', { name: 'Sur' }));

    const activeChips = container.querySelectorAll('.month-chip--active');
    expect(activeChips).toHaveLength(1);
    expect(activeChips[0]?.textContent).toContain('noviembre');
  });

  it('renders approximate badge and sources disclosure when season has them', () => {
    const anomaly = buildMildiuDeLaVid();

    render(<AnomalyRiskSeasonSection anomaly={anomaly} />);

    expect(screen.getAllByText('Aproximado')).toHaveLength(2);
    expect(
      screen.getByText(/Estación de Avisos Agrícolas/)
    ).toBeInTheDocument();
  });

  it('renders infection criteria conditions selectively without humid hours', () => {
    const anomaly = buildMildiuDeLaVid({
      infectionCriteria: {
        consecutiveDays: 1,
        meanTemperature: { min: 10 },
        minimumPrecipitation: 10,
        sources: ['Regla de los tres dieces']
      }
    });

    render(<AnomalyRiskSeasonSection anomaly={anomaly} />);

    expect(
      screen.getByRole('heading', { name: 'Condiciones de infección' })
    ).toBeInTheDocument();
    expect(screen.getByText('en un día')).toBeInTheDocument();
    expect(screen.getAllByText('media ≥ 10 °C')).toHaveLength(2);
    expect(screen.getByText('≥ 10 mm de lluvia')).toBeInTheDocument();
    expect(screen.queryByText(/h de humedad/)).not.toBeInTheDocument();
  });

  it('renders infection criteria with humid hours and minimum temperature', () => {
    const anomaly = buildMildiuDeLaVid({
      infectionCriteria: {
        consecutiveDays: 2,
        minimumTemperature: 12,
        humidHours: 8
      }
    });

    render(<AnomalyRiskSeasonSection anomaly={anomaly} />);

    expect(screen.getByText('en 2 días consecutivos')).toBeInTheDocument();
    expect(screen.getByText('mínima ≥ 12 °C')).toBeInTheDocument();
    expect(screen.getByText('8 h de humedad')).toBeInTheDocument();
    expect(screen.queryByText(/mm de lluvia/)).not.toBeInTheDocument();
  });
});
