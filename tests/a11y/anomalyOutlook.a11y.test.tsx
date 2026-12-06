import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import '../../src/i18n/messages/anomalyOutlook';
import AnomalyOutlookPanel, {
  type AnomalyOutlookPanelProps
} from '../../src/pages/locations/LocationLayoutPage/components/outlook/AnomalyOutlookPanel';
import type { AnomalyOutlook } from '../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildEmergenceFlight,
  buildEmergenceWindow,
  buildThresholdForecast,
  buildThresholdNoDate,
  buildThresholdReached,
  buildThresholdTypicalRange,
  buildUnavailableAnomalyOutlook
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

function renderPanel(data: AnomalyOutlook) {
  return render(
    <MemoryRouter>
      <main>
        <AnomalyOutlookPanel query={loadedQuery(data)} />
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

  it('has no violations without site coordinates', async () => {
    const { container } = renderPanel(buildUnavailableAnomalyOutlook());

    expect(
      screen.getByRole('heading', { name: 'Fija la ubicación en el mapa' })
    ).toBeVisible();
    await expectNoAxeViolations(container);
  });
});
