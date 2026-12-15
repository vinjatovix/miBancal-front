import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AnomalyInlineEditForm } from '../../../../../src/pages/anomalies/AnomalyDetail/components/AnomalyInlineEditForm';
import { updateAnomaly } from '../../../../../src/services/anomalies.service';
import { getGardenInputList } from '../../../../../src/services/gardenInputs.service';
import {
  buildDisorderWithoutSeason,
  buildMildiuDeLaVid,
  buildPestWithRiskSeason
} from '../../../../fixtures/anomalies/anomaliesFixture';
import { buildAnomaly } from '../../../../fixtures/anomalies/buildAnomaly';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

vi.mock('../../../../../src/services/anomalies.service', () => ({
  updateAnomaly: vi.fn()
}));

vi.mock('../../../../../src/services/gardenInputs.service', () => ({
  getGardenInputList: vi.fn()
}));

const mockedUpdateAnomaly = vi.mocked(updateAnomaly);
const mockedGetGardenInputList = vi.mocked(getGardenInputList);

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetGardenInputList.mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalItems: 0, totalPages: 0 }
  });
});

describe('AnomalyInlineEditForm - Season and Infection Criteria', () => {
  it('hides season controls when anomaly category is disorder', () => {
    const disorder = buildDisorderWithoutSeason();

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={disorder}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    expect(
      screen.queryByLabelText('Incluir temporada de riesgo')
    ).not.toBeInTheDocument();
  });

  it('renders season controls unchecked initially when pest has no season', () => {
    const pest = buildAnomaly({ category: 'pest', riskSeason: undefined });

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={pest}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    const checkbox = screen.getByLabelText('Incluir temporada de riesgo');
    expect(checkbox).not.toBeChecked();
    expect(screen.queryByText('Meses de actividad')).not.toBeInTheDocument();
  });

  it('enables month selection and temperature inputs when checking season', async () => {
    const user = userEvent.setup();
    const pest = buildAnomaly({ category: 'pest', riskSeason: undefined });

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={pest}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    await user.click(screen.getByLabelText('Incluir temporada de riesgo'));

    expect(
      screen.getByRole('group', { name: 'Meses de actividad' })
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Temperatura media mínima (°C)')
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Temperatura media máxima (°C)')
    ).toBeInTheDocument();
  });

  it('submits riskSeason: null when unchecking previously active season', async () => {
    const user = userEvent.setup();
    const pest = buildPestWithRiskSeason();
    mockedUpdateAnomaly.mockResolvedValue({ anomaly: pest, etag: '"2"' });

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={pest}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    await user.click(screen.getByLabelText('Incluir temporada de riesgo'));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mockedUpdateAnomaly).toHaveBeenCalledWith(
      'arana-roja',
      { riskSeason: null },
      '"1"'
    );
  });

  it('submits infectionCriteria: null when unchecking infection criteria on disease', async () => {
    const user = userEvent.setup();
    const disease = buildMildiuDeLaVid();
    mockedUpdateAnomaly.mockResolvedValue({ anomaly: disease, etag: '"2"' });

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={disease}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    await user.click(screen.getByLabelText('Incluir criterios de infección'));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mockedUpdateAnomaly).toHaveBeenCalledWith(
      'mildiu-de-la-vid',
      { infectionCriteria: null },
      '"1"'
    );
  });

  it('submits humidHours: null when clearing humid hours while preserving precipitation', async () => {
    const user = userEvent.setup();
    const disease = buildMildiuDeLaVid({
      infectionCriteria: {
        consecutiveDays: 1,
        minimumTemperature: 10,
        humidHours: 12,
        minimumPrecipitation: 10
      }
    });
    mockedUpdateAnomaly.mockResolvedValue({ anomaly: disease, etag: '"2"' });

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={disease}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    const humidHoursInput = screen.getByLabelText(
      'Horas con humedad relativa ≥ 90 %'
    );
    await user.clear(humidHoursInput);
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mockedUpdateAnomaly).toHaveBeenCalledWith(
      'mildiu-de-la-vid',
      {
        infectionCriteria: {
          consecutiveDays: 1,
          minimumTemperature: 10,
          humidHours: null,
          minimumPrecipitation: 10
        }
      },
      '"1"'
    );
  });

  it('prevents submission and displays validation error when active season has no months selected', async () => {
    const user = userEvent.setup();
    const pest = buildAnomaly({ category: 'pest', riskSeason: undefined });

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={pest}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    await user.click(screen.getByLabelText('Incluir temporada de riesgo'));
    const minTemp = screen.getByLabelText('Temperatura media mínima (°C)');
    await user.type(minTemp, '10');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mockedUpdateAnomaly).not.toHaveBeenCalled();
    expect(
      screen.getByText('Selecciona al menos un mes de actividad.')
    ).toBeInTheDocument();
  });

  it('submits both riskSeason: null and infectionCriteria: null when unchecking risk season on a disease', async () => {
    const user = userEvent.setup();
    const disease = buildMildiuDeLaVid();
    mockedUpdateAnomaly.mockResolvedValue({ anomaly: disease, etag: '"2"' });

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={disease}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    await user.click(screen.getByLabelText('Incluir temporada de riesgo'));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mockedUpdateAnomaly).toHaveBeenCalledWith(
      'mildiu-de-la-vid',
      {
        riskSeason: null,
        infectionCriteria: null
      },
      '"1"'
    );
  });

  it('submits both riskSeason: null and infectionCriteria: null when changing category from disease to disorder', async () => {
    const user = userEvent.setup();
    const disease = buildMildiuDeLaVid();
    mockedUpdateAnomaly.mockResolvedValue({ anomaly: disease, etag: '"2"' });

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={disease}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    const categorySelect = screen.getByLabelText(/Categoría/);
    await user.selectOptions(categorySelect, 'disorder');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mockedUpdateAnomaly).toHaveBeenCalledWith(
      'mildiu-de-la-vid',
      {
        category: 'disorder',
        riskSeason: null,
        infectionCriteria: null
      },
      '"1"'
    );
  });
});
