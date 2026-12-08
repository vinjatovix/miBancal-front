import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import OutlookAffectedCropsSection from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/OutlookAffectedCropsSection';
import type { BedCropsGroupView } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/threatenedCropsView';

const MOCK_GROUPS: readonly BedCropsGroupView[] = [
  {
    bedId: 'bed-1',
    bedName: 'Bancal Huerto 1',
    crops: [
      {
        plantId: 'plant-tomate',
        plantName: 'Tomate Marmande',
        plantSlug: 'tomate',
        count: 128,
        warnings: []
      },
      {
        plantId: 'plant-lechuga',
        plantName: 'Lechuga Batavia',
        plantSlug: 'lechuga',
        count: 1,
        warnings: []
      }
    ]
  },
  {
    bedId: 'bed-2',
    bedName: 'Invernadero Principal',
    crops: [
      {
        plantId: 'plant-pimiento',
        plantName: 'Pimiento Padrón',
        plantSlug: 'pimiento',
        count: 9,
        warnings: [
          {
            code: 'greenhouse',
            label: 'Invernadero',
            description:
              'En invernadero: el clima exterior puede subestimar las condiciones reales de temperatura y humedad.'
          }
        ]
      }
    ]
  }
];

describe('OutlookAffectedCropsSection', () => {
  it('renders section heading and lists grouped crops by bed', () => {
    render(<OutlookAffectedCropsSection groups={MOCK_GROUPS} />);

    expect(
      screen.getByRole('heading', { level: 4, name: /Cultivos amenazados/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Bancal Huerto 1')).toBeInTheDocument();
    expect(screen.getByText('Tomate Marmande')).toBeInTheDocument();
    expect(screen.getByText('Lechuga Batavia')).toBeInTheDocument();
    expect(screen.getByText('Invernadero Principal')).toBeInTheDocument();
    expect(screen.getByText('Pimiento Padrón')).toBeInTheDocument();
  });

  it.each([
    'Invernadero',
    'En invernadero: el clima exterior puede subestimar las condiciones reales de temperatura y humedad.'
  ])('shows the greenhouse warning text «%s»', (text) => {
    render(<OutlookAffectedCropsSection groups={MOCK_GROUPS} />);

    expect(screen.getByText(text)).toBeVisible();
  });

  it('shows how many crops of a plant are threatened', () => {
    render(<OutlookAffectedCropsSection groups={MOCK_GROUPS} />);

    expect(screen.getByText('128 ejemplares')).toBeVisible();
  });

  it('omits the number of crops when a plant has a single one', () => {
    render(<OutlookAffectedCropsSection groups={MOCK_GROUPS} />);

    expect(screen.queryByText('1 ejemplares')).not.toBeInTheDocument();
  });

  it('returns null when groups array is empty', () => {
    const { container } = render(<OutlookAffectedCropsSection groups={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
