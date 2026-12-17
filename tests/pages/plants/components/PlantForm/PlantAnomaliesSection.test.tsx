import '@testing-library/jest-dom/vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

import { PlantAnomaliesSection } from '../../../../../src/pages/plants/components/PlantForm/PlantAnomaliesSection';
import type { PlantFormState } from '../../../../../src/pages/plants/components/PlantForm/types';
import { initialPlantFormState } from '../../../../../src/pages/plants/components/PlantForm/utils/plantFormStateMappers';
import {
  getAnomalyCatalogSummaries,
  getAnomalySummariesBySlugs
} from '../../../../../src/services/anomalies.service';
import {
  buildAnomalySummary,
  buildRetiredAnomalySummary
} from '../../../../fixtures/anomalies/buildAnomalySummary';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

vi.mock('../../../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn(),
  getAnomalySummariesBySlugs: vi.fn()
}));

const mockedGetCatalog = vi.mocked(getAnomalyCatalogSummaries);
const mockedGetSummaries = vi.mocked(getAnomalySummariesBySlugs);

const MILDIU = buildAnomalySummary();
const PULGON = buildAnomalySummary({
  slug: 'pulgon-verde',
  name: 'Pulgón verde',
  category: 'pest'
});
const OIDIO = buildAnomalySummary({ slug: 'oidio', name: 'Oídio' });

function Harness({
  originalAnomalies,
  errors = {}
}: {
  readonly originalAnomalies: string[];
  readonly errors?: Record<string, string>;
}) {
  const [values, setValues] = useState<PlantFormState>({
    ...initialPlantFormState(),
    anomalies: [...originalAnomalies]
  });
  return (
    <PlantAnomaliesSection
      values={values}
      errors={errors}
      onChange={<K extends keyof PlantFormState>(
        field: K,
        value: PlantFormState[K]
      ) => setValues((prev) => ({ ...prev, [field]: value }))}
      originalAnomalies={originalAnomalies}
    />
  );
}

function selectedList() {
  return screen.getByRole('list', { name: 'Plagas y enfermedades elegidas' });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetCatalog.mockResolvedValue([MILDIU, PULGON, OIDIO]);
  mockedGetSummaries.mockResolvedValue([PULGON, MILDIU]);
});

describe('PlantAnomaliesSection', () => {
  it('renders a fieldset with its legend', () => {
    renderWithProviders(<Harness originalAnomalies={[]} />);

    expect(
      screen.getByRole('group', { name: 'Plagas y enfermedades' })
    ).toBeInTheDocument();
  });

  it('lists the saved anomalies with name and category in order', async () => {
    renderWithProviders(
      <Harness originalAnomalies={['pulgon-verde', 'mildiu']} />
    );

    await within(selectedList()).findByText('Pulgón verde');
    const items = within(selectedList()).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Pulgón verde');
    expect(items[0]).toHaveTextContent('Plaga');
    expect(items[1]).toHaveTextContent('Mildiu');
    expect(items[1]).toHaveTextContent('Enfermedad');
  });

  it('appends a picked anomaly at the end', async () => {
    renderWithProviders(<Harness originalAnomalies={['pulgon-verde']} />);

    await userEvent.type(
      await screen.findByRole('combobox', {
        name: 'Buscar plaga, enfermedad o desorden'
      }),
      'oid'
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'Oídio · Enfermedad' })
    );

    const items = within(selectedList()).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[1]).toHaveTextContent('Oídio');
  });

  it('removes an anomaly with its remove button', async () => {
    renderWithProviders(
      <Harness originalAnomalies={['pulgon-verde', 'mildiu']} />
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Quitar Pulgón verde' })
    );

    const items = within(selectedList()).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Mildiu');
  });

  it('shows the slug without the retired badge while summaries load', () => {
    mockedGetSummaries.mockImplementation(() => new Promise(() => {}));

    renderWithProviders(<Harness originalAnomalies={['mildiu']} />);

    const item = within(selectedList()).getByRole('listitem');
    expect(item).toHaveTextContent('mildiu');
    expect(item).not.toHaveTextContent('Retirada');
  });

  it('keeps the saved list visible when the catalog fails', async () => {
    mockedGetCatalog.mockRejectedValue(new Error('boom'));

    renderWithProviders(<Harness originalAnomalies={['mildiu']} />);

    expect(
      await screen.findByText(
        'No se ha podido cargar el catálogo de anomalías.'
      )
    ).toBeInTheDocument();
    expect(
      await within(selectedList()).findByText('Mildiu')
    ).toBeInTheDocument();
  });

  describe('retired anomalies', () => {
    it('shows name, category and the retired badge for a deleted summary', async () => {
      mockedGetSummaries.mockResolvedValue([
        buildRetiredAnomalySummary({ slug: 'oidio', name: 'Oídio' })
      ]);

      renderWithProviders(<Harness originalAnomalies={['oidio']} />);

      const item = await within(selectedList()).findByText('Oídio');
      const row = item.closest('li');
      expect(row).toHaveTextContent('Enfermedad');
      expect(row).toHaveTextContent('Retirada');
      expect(
        within(row as HTMLElement).getByRole('button', { name: 'Quitar Oídio' })
      ).toBeInTheDocument();
    });

    it('shows the slug and the retired badge when there is no summary', async () => {
      mockedGetSummaries.mockResolvedValue([]);

      renderWithProviders(<Harness originalAnomalies={['desconocida']} />);

      const item = within(selectedList()).getByRole('listitem');
      expect(item).toHaveTextContent('desconocida');
      expect(await within(item).findByText('Retirada')).toBeInTheDocument();
    });

    it('links the row error to the remove button', async () => {
      mockedGetSummaries.mockResolvedValue([
        buildRetiredAnomalySummary({ slug: 'oidio', name: 'Oídio' })
      ]);

      renderWithProviders(
        <Harness
          originalAnomalies={['oidio']}
          errors={{ anomaly_0: 'Esta anomalía está retirada.' }}
        />
      );

      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent('Esta anomalía está retirada.');
      expect(
        await screen.findByRole('button', { name: 'Quitar Oídio' })
      ).toHaveAttribute('aria-describedby', alert.id);
    });
  });
});
