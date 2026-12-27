import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import '../../src/i18n/messages/anomalyOutlook';
import AnomalyOutlookPanel, {
  type AnomalyOutlookPanelProps
} from '../../src/pages/locations/LocationLayoutPage/components/outlook/AnomalyOutlookPanel';
import type { LocationBedInfo } from '../../src/pages/locations/LocationLayoutPage/hooks/useLocationBedsLookup';
import type { RemedyPurpose } from '../../src/types/Anomaly/Anomaly';
import type { AnomalyOutlook } from '../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildEmergenceFlight,
  buildEmergenceWindow,
  buildInfectionEvent,
  buildOutlookCrop,
  buildOutlookRemedy,
  buildSeasonOnlyWeatherRiskEntry,
  buildThresholdForecast,
  buildThresholdNoDate,
  buildThresholdReached,
  buildThresholdTypicalRange,
  buildUnavailableAnomalyOutlook,
  buildWeatherRiskDays,
  buildWeatherRiskEntry,
  unknownValue
} from '../fixtures/locations/buildAnomalyOutlook';
import { expectNoAxeViolations } from '../test-utils/axe';

function loadedQuery(data: AnomalyOutlook): AnomalyOutlookPanelProps['query'] {
  return {
    data,
    error: null,
    isError: false,
    isFetching: false,
    refetch: vi.fn()
  };
}

function expectExpanded(toggle: HTMLElement) {
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(
    document.getElementById(toggle.getAttribute('aria-controls') ?? '')
  ).toBeVisible();
}

function renderPanel(
  data: AnomalyOutlook,
  initialRoute = '/locations/loc-1/layout?tab=plagas&scope=all',
  panelProps: Partial<AnomalyOutlookPanelProps> = {}
) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <main>
        <AnomalyOutlookPanel query={loadedQuery(data)} {...panelProps} />
      </main>
    </MemoryRouter>
  );
}

const OUTLOOK = buildAnomalyOutlook({
  hemisphere: 'south',
  emergenceWindows: [
    buildEmergenceWindow({ slug: 'pulgon', name: 'Pulgón', attention: 'now' }),
    buildEmergenceWindow({
      slug: 'mosca',
      name: 'Mosca blanca',
      attention: 'soon',
      approximate: true,
      daysWithoutWeather: 2,
      flights: [
        buildEmergenceFlight({
          state: 'over',
          thresholds: [
            buildThresholdReached({ point: 'start' }),
            buildThresholdReached({ point: 'end', reachedAt: '2026-06-01' })
          ]
        }),
        buildEmergenceFlight({
          generation: 2,
          state: 'expected',
          thresholds: [buildThresholdForecast(), buildThresholdTypicalRange()]
        }),
        buildEmergenceFlight({
          generation: 3,
          state: 'expected',
          thresholds: [buildThresholdTypicalRange({ point: 'start' })]
        })
      ],
      remedies: []
    }),
    buildEmergenceWindow({
      slug: 'trips',
      name: 'Trips',
      attention: 'none',
      started: false,
      flights: [
        buildEmergenceFlight({
          state: 'expected',
          thresholds: [buildThresholdNoDate('notReachedWithinYear')]
        })
      ]
    })
  ]
});

const OUTLOOK_WITH_RISKS = buildAnomalyOutlook({
  hemisphere: 'south',
  emergenceWindows: [
    buildEmergenceWindow({ slug: 'pulgon', name: 'Pulgón', attention: 'now' })
  ],
  weatherRisks: [
    buildWeatherRiskEntry({
      approximate: true,
      attention: 'now',
      days: buildWeatherRiskDays({
        day: { infection: 'notMet' },
        byDate: {
          '2026-11-30': { infection: 'met', inSeason: false },
          '2026-12-01': { infection: 'met' },
          '2026-12-02': { infection: 'met' },
          '2026-12-05': { infection: 'met' },
          '2026-12-06': { infection: 'met' },
          '2026-12-10': { infection: 'met' },
          '2026-12-15': { infection: 'withoutWeather' },
          '2026-12-16': { infection: unknownValue('partial') }
        }
      }),
      infectionEvents: [
        buildInfectionEvent({
          firstDay: '2026-11-30',
          requirementMetOn: '2026-12-01',
          lastDay: '2026-12-01',
          timing: 'ended'
        }),
        buildInfectionEvent({
          firstDay: '2026-12-02',
          requirementMetOn: '2026-12-02',
          lastDay: '2026-12-02',
          timing: 'ended'
        }),
        buildInfectionEvent({
          firstDay: '2026-12-05',
          requirementMetOn: '2026-12-06',
          lastDay: '2026-12-06',
          timing: 'underWay'
        }),
        buildInfectionEvent({
          firstDay: '2026-12-10',
          requirementMetOn: '2026-12-10',
          lastDay: '2026-12-10',
          timing: 'expected'
        })
      ]
    }),
    buildSeasonOnlyWeatherRiskEntry({
      approximate: true,
      daysWithoutWeather: 2
    }),
    buildWeatherRiskEntry({
      slug: 'oidio',
      name: 'Oídio',
      attention: 'none',
      approximate: true,
      category: unknownValue('virus'),
      infectionEvents: [buildInfectionEvent({ timing: unknownValue('paused') })]
    }),
    buildSeasonOnlyWeatherRiskEntry({
      slug: 'rara',
      name: 'Rara',
      attention: unknownValue('later'),
      approximate: true,
      days: [],
      remedies: [
        buildOutlookRemedy({
          purposes: [unknownValue<RemedyPurpose>('monitoring')]
        })
      ]
    })
  ]
});

const GREENHOUSE_BED: LocationBedInfo = {
  id: 'bed-greenhouse',
  name: 'Bancal Invernadero',
  environment: 'greenhouse'
};

const INDOOR_BED: LocationBedInfo = {
  id: 'bed-indoor',
  name: 'Bancal Interior',
  environment: 'indoor'
};

const CROPS_OUTLOOK = buildAnomalyOutlook({
  emergenceWindows: [
    buildEmergenceWindow({
      slug: 'pulgon',
      name: 'Pulgón',
      attention: 'now',
      affectedCrops: [
        buildOutlookCrop({
          plantInstanceId: 'inst-1',
          bedId: GREENHOUSE_BED.id,
          plantSlug: 'tomate',
          warnings: ['greenhouse']
        })
      ]
    })
  ],
  cropsWithoutAnomalyList: [
    buildOutlookCrop({
      plantInstanceId: 'inst-2',
      bedId: GREENHOUSE_BED.id,
      plantSlug: 'lechuga'
    })
  ]
});

describe('anomaly outlook accessibility', () => {
  it.each(['light', 'dark'] as const)(
    'has no violations with the quiet group collapsed (%s theme)',
    async (theme) => {
      const { container } = renderPanel(OUTLOOK);

      await expectNoAxeViolations(container, { theme });
    }
  );

  it('has no violations with the quiet group and a degree days detail expanded', async () => {
    const user = userEvent.setup();
    const { container } = renderPanel(OUTLOOK);
    const quietToggle = screen.getByRole('button', {
      name: 'Sin atención por ahora (1)'
    });
    await user.click(quietToggle);
    const degreeDaysToggle = screen.getAllByRole('button', {
      name: 'Ver grados-día de cada momento'
    })[0];
    await user.click(degreeDaysToggle);

    expectExpanded(quietToggle);
    expectExpanded(degreeDaysToggle);
    await expectNoAxeViolations(container);
  });

  it.each(['light', 'dark'] as const)(
    'has no violations with the weather risks collapsed (%s theme)',
    async (theme) => {
      const { container } = renderPanel(OUTLOOK_WITH_RISKS);

      expect(
        screen.getByRole('heading', { level: 3, name: 'Riesgos por el clima' })
      ).toBeVisible();
      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no violations with the quiet risks and the ended events expanded (%s theme)',
    async (theme) => {
      const user = userEvent.setup();
      const { container } = renderPanel(OUTLOOK_WITH_RISKS);
      const quietToggle = screen.getByRole('button', {
        name: 'Sin atención por ahora (1)'
      });
      const endedToggle = screen.getByRole('button', {
        name: 'Condiciones de infección ya terminadas (2)'
      });
      await user.click(quietToggle);
      await user.click(endedToggle);

      expectExpanded(quietToggle);
      expectExpanded(endedToggle);
      await expectNoAxeViolations(container, { theme });
    }
  );

  it('has no violations without site coordinates', async () => {
    const { container } = renderPanel(buildUnavailableAnomalyOutlook());

    expect(
      screen.getByRole('heading', { name: 'Fija la ubicación en el mapa' })
    ).toBeVisible();
    await expectNoAxeViolations(container);
  });

  it.each(['light', 'dark'] as const)(
    'has no violations with the filter bar, threatened crops, and crops without information (%s theme)',
    async (theme) => {
      const { container } = renderPanel(
        CROPS_OUTLOOK,
        '/locations/loc-1/layout?tab=plagas',
        { beds: [GREENHOUSE_BED] }
      );

      expect(
        screen.getByRole('list', { name: 'Cultivos amenazados' })
      ).toBeVisible();
      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no violations with the indoor bed notice (%s theme)',
    async (theme) => {
      const { container } = renderPanel(
        CROPS_OUTLOOK,
        '/locations/loc-1/layout?tab=plagas&scope=crops&bed=bed-indoor',
        { beds: [GREENHOUSE_BED, INDOOR_BED] }
      );

      expect(
        screen.getByRole('heading', {
          name: 'Bancal de interior aislado del clima'
        })
      ).toBeVisible();
      await expectNoAxeViolations(container, { theme });
    }
  );
});
