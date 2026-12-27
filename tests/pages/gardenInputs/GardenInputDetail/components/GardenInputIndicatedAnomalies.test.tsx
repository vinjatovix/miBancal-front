import '@testing-library/jest-dom/vitest';
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GardenInputIndicatedAnomalies } from '../../../../../src/pages/gardenInputs/GardenInputDetail/components/GardenInputIndicatedAnomalies';
import { getAnomalyList } from '../../../../../src/services/anomalies.service';
import { buildAnomalyListItem } from '../../../../fixtures/anomalies/buildAnomaly';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

vi.mock('../../../../../src/services/anomalies.service', () => ({
  getAnomalyList: vi.fn()
}));

const mockedGetAnomalyList = vi.mocked(getAnomalyList);

describe('GardenInputIndicatedAnomalies', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns null when query returns empty anomalies list', async () => {
    mockedGetAnomalyList.mockResolvedValue({
      data: [],
      pagination: { page: 1, limit: 100, totalItems: 0, totalPages: 0 }
    });

    const { container, queryClient } = renderWithProviders(
      <GardenInputIndicatedAnomalies inputSlug="caldo-bordeles" />
    );

    await waitFor(() => {
      expect(mockedGetAnomalyList).toHaveBeenCalledWith({
        filters: { remedy: 'caldo-bordeles' },
        pagination: { page: 1, limit: 100 },
        sort: { field: 'name', direction: 'asc' },
        fields: ['id', 'slug', 'name', 'category']
      });
      expect(queryClient.isFetching()).toBe(0);
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('returns null when service rejects with error', async () => {
    mockedGetAnomalyList.mockRejectedValue(new Error('Network error'));

    const { container, queryClient } = renderWithProviders(
      <GardenInputIndicatedAnomalies inputSlug="caldo-bordeles" />
    );

    await waitFor(() => {
      expect(mockedGetAnomalyList).toHaveBeenCalled();
      expect(queryClient.isFetching()).toBe(0);
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('skips query and returns null when inputSlug is undefined', () => {
    const { container } = renderWithProviders(
      <GardenInputIndicatedAnomalies inputSlug={undefined} />
    );

    expect(mockedGetAnomalyList).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it('renders section title and anomaly chips linking to anomaly detail', async () => {
    const anomaly = buildAnomalyListItem({
      id: 'anomaly-1',
      slug: 'oidio',
      name: 'Oídio',
      category: 'disease'
    });
    mockedGetAnomalyList.mockResolvedValue({
      data: [anomaly],
      pagination: { page: 1, limit: 100, totalItems: 1, totalPages: 1 }
    });

    renderWithProviders(
      <GardenInputIndicatedAnomalies inputSlug="caldo-bordeles" />
    );

    const heading = await screen.findByRole('heading', {
      level: 2,
      name: 'Indicado contra'
    });
    const chip = screen.getByRole('link', { name: /Oídio/i });
    const categoryBadge = screen.getByText('Enfermedad');

    expect(mockedGetAnomalyList).toHaveBeenCalledWith({
      filters: { remedy: 'caldo-bordeles' },
      pagination: { page: 1, limit: 100 },
      sort: { field: 'name', direction: 'asc' },
      fields: ['id', 'slug', 'name', 'category']
    });
    expect(heading).toBeInTheDocument();
    expect(chip).toHaveAttribute('href', '/anomalies/oidio');
    expect(categoryBadge).toBeInTheDocument();
  });

  it('encodes the slug in the link to the anomaly', async () => {
    mockedGetAnomalyList.mockResolvedValue({
      data: [buildAnomalyListItem({ slug: 'araña roja', name: 'Araña roja' })],
      pagination: { page: 1, limit: 100, totalItems: 1, totalPages: 1 }
    });

    renderWithProviders(
      <GardenInputIndicatedAnomalies inputSlug="caldo-bordeles" />
    );

    expect(
      await screen.findByRole('link', { name: /Araña roja/ })
    ).toHaveAttribute('href', '/anomalies/ara%C3%B1a%20roja');
  });
});
