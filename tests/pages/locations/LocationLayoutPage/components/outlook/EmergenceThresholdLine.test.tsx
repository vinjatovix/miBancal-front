import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import EmergenceThresholdLine from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/EmergenceThresholdLine';
import type { EmergenceThresholdOutlook } from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildEmergenceWindowView,
  buildThresholdForecast,
  buildThresholdNoDate,
  buildThresholdReached,
  buildThresholdTypicalRange,
  buildThresholdTypicalRangeOpen,
  singleFlight,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const AS_OF = '2026-12-06';

function renderLine(
  threshold: EmergenceThresholdOutlook,
  windowApproximate = false
) {
  const [flight] = buildEmergenceWindowView({
    flights: singleFlight([threshold])
  }).flights;
  return render(
    <ul>
      <EmergenceThresholdLine
        threshold={flight.thresholds[0]}
        asOf={AS_OF}
        windowApproximate={windowApproximate}
      />
    </ul>
  );
}

function lineText(): string {
  return screen.getByRole('listitem').textContent ?? '';
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2030-06-15T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('EmergenceThresholdLine', () => {
  it.each<[EmergenceThresholdOutlook, string]>([
    [buildThresholdReached({ point: 'start' }), 'Empieza a vigilar'],
    [buildThresholdReached({ point: 'peak' }), 'Momento de más presencia'],
    [buildThresholdReached({ point: 'end' }), 'Deja de aparecer'],
    [
      buildThresholdReached({ point: unknownValue('late') }),
      'Momento no disponible'
    ]
  ])('labels the point of the threshold', (threshold, label) => {
    renderLine(threshold);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it.each<[string, EmergenceThresholdOutlook, string]>([
    [
      'today',
      buildThresholdReached({ point: 'start', reachedAt: '2026-12-06' }),
      'Empieza a vigilar: alcanzado el 6 de diciembre (hoy)'
    ],
    [
      'one day ago',
      buildThresholdReached({ point: 'start', reachedAt: '2026-12-05' }),
      'Empieza a vigilar: alcanzado el 5 de diciembre (hace 1 día)'
    ],
    [
      'three days ago',
      buildThresholdReached({ point: 'start', reachedAt: '2026-12-03' }),
      'Empieza a vigilar: alcanzado el 3 de diciembre (hace 3 días)'
    ],
    [
      'tomorrow',
      buildThresholdForecast({ point: 'peak', expectedAt: '2026-12-07' }),
      'Momento de más presencia: previsto el 7 de diciembre (mañana)'
    ],
    [
      'in five days',
      buildThresholdForecast({ point: 'peak', expectedAt: '2026-12-11' }),
      'Momento de más presencia: previsto el 11 de diciembre (dentro de 5 días)'
    ],
    [
      'a typical range',
      buildThresholdTypicalRange({
        earliestAt: '2026-12-20',
        latestAt: '2027-01-24'
      }),
      'Deja de aparecer: entre el 20 de diciembre y el 24 de enero de 2027, según las temperaturas habituales de la zona'
    ],
    [
      'an open typical range',
      buildThresholdTypicalRangeOpen({
        earliestAt: '2027-02-01',
        latestAfter: '2027-12-05'
      }),
      'Deja de aparecer: a partir del 1 de febrero de 2027; podría retrasarse más allá del 5 de diciembre de 2027'
    ],
    [
      'incomplete weather history',
      buildThresholdNoDate('weatherHistoryIncomplete'),
      'Deja de aparecer: sin fecha: faltan datos del tiempo de demasiados días'
    ],
    [
      'missing typical temperatures',
      buildThresholdNoDate('typicalTemperaturesUnavailable'),
      'Deja de aparecer: sin fecha: todavía no hay temperaturas habituales de la zona'
    ],
    [
      'not reached within a year',
      buildThresholdNoDate('notReachedWithinYear'),
      'Deja de aparecer: sin fecha: no se alcanza en el próximo año'
    ],
    [
      'an unknown no-date reason',
      buildThresholdNoDate(unknownValue('stationOffline')),
      'Deja de aparecer: sin fecha: no disponible'
    ],
    [
      'an unknown situation',
      buildThresholdReached({ point: 'end', state: unknownValue('skipped') }),
      'Deja de aparecer: no disponible'
    ],
    [
      'a date that is not a calendar day',
      buildThresholdReached({
        point: 'start',
        reachedAt: '2026-12-03T00:00:00Z'
      }),
      'Empieza a vigilar: alcanzado el 2026-12-03T00:00:00Z (distancia no disponible)'
    ]
  ])(
    'describes %s against asOf, not the device clock',
    (_label, threshold, text) => {
      renderLine(threshold);

      expect(lineText()).toBe(text);
    }
  );

  it('shows the approximate mark as text when the threshold is approximate', () => {
    renderLine(buildThresholdReached({ approximate: true }));

    expect(screen.getByText('Aproximado')).toBeInTheDocument();
  });

  it('omits the approximate mark otherwise', () => {
    renderLine(buildThresholdReached({ approximate: false }));

    expect(screen.queryByText('Aproximado')).not.toBeInTheDocument();
  });

  it('leaves the mark to the card when the whole window is approximate', () => {
    renderLine(buildThresholdReached({ approximate: true }), true);

    expect(screen.queryByText('Aproximado')).not.toBeInTheDocument();
  });
});
