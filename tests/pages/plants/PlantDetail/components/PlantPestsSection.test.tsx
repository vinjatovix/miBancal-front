import '@testing-library/jest-dom/vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { PlantPestsSection } from '../../../../../src/pages/plants/PlantDetail/components/PlantPestsSection';
import { getAnomalySummariesBySlugs } from '../../../../../src/services/anomalies.service';
import {
  buildAnomalySummary,
  buildRetiredAnomalySummary
} from '../../../../fixtures/anomalies/buildAnomalySummary';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

vi.mock('../../../../../src/services/anomalies.service', () => ({
  getAnomalySummariesBySlugs: vi.fn()
}));

const mockedGetSummaries = vi.mocked(getAnomalySummariesBySlugs);

const SLUGS = ['golpe-de-sol', 'mildiu', 'pulgon-verde', 'oidio'];

const SUMMARIES = [
  buildAnomalySummary(),
  buildAnomalySummary({
    slug: 'pulgon-verde',
    name: 'Pulgón verde',
    category: 'pest'
  }),
  buildAnomalySummary({
    slug: 'golpe-de-sol',
    name: 'Golpe de sol',
    category: 'disorder'
  }),
  buildRetiredAnomalySummary({ slug: 'oidio', name: 'Oídio' })
];

function renderSection(anomalies?: readonly string[]) {
  return renderWithProviders(<PlantPestsSection anomalies={anomalies} />);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('PlantPestsSection', () => {
  it('shows a loader while the summaries load', () => {
    mockedGetSummaries.mockImplementation(() => new Promise(() => {}));

    renderSection(SLUGS);

    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('groups the active anomalies by category with links to their detail', async () => {
    mockedGetSummaries.mockResolvedValue(SUMMARIES);

    renderSection(SLUGS);

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Anomalías'
      })
    ).toBeInTheDocument();
    const groups = await screen.findAllByRole('region');
    expect(
      screen
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual(['Plaga', 'Enfermedad', 'Desorden']);
    expect(groups[0]).toHaveAccessibleName('Plaga');
    expect(groups[1]).toHaveAccessibleName('Enfermedad');
    expect(groups[2]).toHaveAccessibleName('Desorden');
    expect(
      within(groups[0]).getByRole('link', { name: 'Pulgón verde' })
    ).toHaveAttribute('href', '/anomalies/pulgon-verde');
    expect(
      within(groups[1]).getByRole('link', { name: 'Mildiu' })
    ).toHaveAttribute('href', '/anomalies/mildiu');
    expect(screen.queryByText('Oídio')).not.toBeInTheDocument();
  });

  it('renders nothing when every anomaly is retired', async () => {
    mockedGetSummaries.mockResolvedValue([buildRetiredAnomalySummary()]);

    const { container } = renderSection(['mildiu']);

    await waitFor(() => expect(mockedGetSummaries).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing and does not call the service without anomalies', () => {
    const { container } = renderSection(undefined);

    expect(mockedGetSummaries).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it('shows a discreet error with a retry button that refetches', async () => {
    mockedGetSummaries.mockRejectedValueOnce(new Error('boom'));
    mockedGetSummaries.mockResolvedValueOnce(SUMMARIES);

    renderSection(SLUGS);

    expect(
      await screen.findByText('No se han podido cargar las anomalías.')
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('link', { name: 'Mildiu' })
    ).toBeInTheDocument();
    expect(mockedGetSummaries).toHaveBeenCalledTimes(2);
  });

  it('encodes the slug in the link to the anomaly', async () => {
    mockedGetSummaries.mockResolvedValue([
      buildAnomalySummary({ slug: 'araña roja', name: 'Araña roja' })
    ]);

    renderSection(['araña roja']);

    expect(
      await screen.findByRole('link', { name: 'Araña roja' })
    ).toHaveAttribute('href', '/anomalies/ara%C3%B1a%20roja');
  });
});
