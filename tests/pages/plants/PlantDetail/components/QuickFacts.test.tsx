import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../../../src/i18n/core/t';
import QuickFacts from '../../../../../src/pages/plants/PlantDetail/components/QuickFacts';
import { reportMissingTranslation } from '../../../../../src/shared/observability/reportMissingTranslation';
import {
  buildPlantWithLifecycle,
  buildPlantWithLight,
  buildPlantWithWatering
} from '../../../../fixtures/plants/buildPlant';

vi.mock(
  '../../../../../src/shared/observability/reportMissingTranslation',
  () => ({
    reportMissingTranslation: vi.fn()
  })
);

describe('QuickFacts', () => {
  beforeEach(() => {
    vi.mocked(reportMissingTranslation).mockClear();
  });

  it('labels full sun as the light type filter does', () => {
    render(<QuickFacts plant={buildPlantWithLight({ type: 'full_sun' })} />);

    expect(screen.getByText('Sol pleno')).toBeInTheDocument();
    expect(
      screen.getByText(t('plant.filters.lightTypeValues.full_sun'))
    ).toBeInTheDocument();
    expect(screen.queryByText('Pleno sol')).not.toBeInTheDocument();
  });

  it('labels partial shade as the light type filter does', () => {
    render(
      <QuickFacts plant={buildPlantWithLight({ type: 'partial_shade' })} />
    );

    expect(
      screen.getByText(t('plant.filters.lightTypeValues.partial_shade'))
    ).toBeInTheDocument();
  });

  it.each(['annual', 'biennial', 'perennial'] as const)(
    'labels the %s lifecycle as the filter does',
    (lifecycle) => {
      render(<QuickFacts plant={buildPlantWithLifecycle(lifecycle)} />);

      expect(
        screen.getByText(t(`plant.filters.lifeCycleValues.${lifecycle}`))
      ).toBeInTheDocument();
    }
  );

  it.each([
    ['daily', 'Diario'],
    ['weekly', 'Semanal'],
    ['biweekly', 'Cada dos semanas'],
    ['monthly', 'Mensual'],
    ['regular', 'Regular'],
    ['none', 'No necesita']
  ])('labels the %s watering frequency as "%s"', (frequency, label) => {
    render(<QuickFacts plant={buildPlantWithWatering({ frequency })} />);

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(reportMissingTranslation).not.toHaveBeenCalled();
  });

  it('shows an unlisted watering frequency as received', () => {
    render(
      <QuickFacts
        plant={buildPlantWithWatering({ frequency: 'cada 3 días' })}
      />
    );

    expect(screen.getByText('cada 3 días')).toBeInTheDocument();
  });

  it('shows and reports an unknown light type', () => {
    render(<QuickFacts plant={buildPlantWithLight({ type: 'full_shade' })} />);

    expect(screen.getByText('full_shade')).toBeInTheDocument();
    expect(
      screen.queryByText('plant.filters.lightTypeValues.full_shade')
    ).not.toBeInTheDocument();
    expect(reportMissingTranslation).toHaveBeenCalledWith(
      'plant.filters.lightTypeValues.full_shade'
    );
  });

  it('reads the light hours from the dictionary', () => {
    render(<QuickFacts plant={buildPlantWithLight({ hoursMin: 6 })} />);

    expect(screen.getByText('6 h o más al día')).toBeInTheDocument();
  });
});
