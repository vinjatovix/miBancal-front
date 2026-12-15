import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import CropsWithoutAnomalySection from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/CropsWithoutAnomalySection';
import type { CropsWithoutAnomalyView } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/threatenedCropsView';

const MOCK_VIEW: CropsWithoutAnomalyView = {
  totalCrops: 15,
  groups: [
    {
      bedId: 'bed-1',
      bedName: 'Bancal Huerto 1',
      crops: [
        {
          plantId: 'plant-rucola',
          plantName: 'Rúcula Selvática',
          plantSlug: 'rucola',
          count: 14,
          warnings: []
        }
      ]
    },
    {
      bedId: 'bed-2',
      bedName: 'Bancal Huerto 2',
      crops: [
        {
          plantId: 'plant-mostaza',
          plantName: 'Mostaza Mizuna',
          plantSlug: 'mostaza',
          count: 1,
          warnings: []
        }
      ]
    }
  ]
};

describe('CropsWithoutAnomalySection', () => {
  it('renders section title and cautionary warning callout', () => {
    render(<CropsWithoutAnomalySection view={MOCK_VIEW} />);

    expect(
      screen.getByRole('heading', { level: 3, name: 'Sin información todavía' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Que estas plantas no tengan plagas o enfermedades catalogadas todavía no significa que no tengan riesgo: vigila su evolución igualmente.'
      )
    ).toBeInTheDocument();
  });

  it('renders uncatalogued crops grouped by bed', () => {
    render(<CropsWithoutAnomalySection view={MOCK_VIEW} />);

    expect(screen.getByText('Bancal Huerto 1')).toBeInTheDocument();
    expect(screen.getByText('Rúcula Selvática')).toBeInTheDocument();
    expect(screen.getByText('Bancal Huerto 2')).toBeInTheDocument();
    expect(screen.getByText('Mostaza Mizuna')).toBeInTheDocument();
  });

  it('shows how many crops of a plant have no information yet', () => {
    render(<CropsWithoutAnomalySection view={MOCK_VIEW} />);

    expect(screen.getByText('14 ejemplares')).toBeVisible();
  });

  it('returns null when totalCrops is 0', () => {
    const { container } = render(
      <CropsWithoutAnomalySection view={{ totalCrops: 0, groups: [] }} />
    );

    expect(container).toBeEmptyDOMElement();
  });
});
