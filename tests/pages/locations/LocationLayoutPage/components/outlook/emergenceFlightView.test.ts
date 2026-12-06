import { describe, expect, it } from 'vitest';

import {
  toFlightViews,
  type EmergenceFlightView
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/emergenceFlightView';
import type { EmergenceFlightOutlook } from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildEmergenceFlight,
  buildThresholdTypicalRange,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

type FlightSummary = Pick<
  EmergenceFlightView,
  'generation' | 'state' | 'highlighted'
>;

function flightSummaries(
  flights: readonly EmergenceFlightOutlook[]
): FlightSummary[] {
  return toFlightViews(flights).map(({ generation, state, highlighted }) => ({
    generation,
    state,
    highlighted
  }));
}

function flight(
  generation: number,
  state: EmergenceFlightOutlook['state']
): EmergenceFlightOutlook {
  return buildEmergenceFlight({ generation, state });
}

describe('toFlightViews', () => {
  it('orders flights by generation and sorts the thresholds of each one', () => {
    const flights = toFlightViews([
      buildEmergenceFlight({
        generation: 2,
        state: 'expected',
        thresholds: [
          buildThresholdTypicalRange({ point: 'end' }),
          buildThresholdTypicalRange({ point: 'start' })
        ]
      }),
      buildEmergenceFlight({ generation: 1, state: 'over' })
    ]);

    expect(flights.map((item) => item.generation)).toEqual([1, 2]);
    expect(flights[1].thresholds.map((item) => item.point)).toEqual([
      'start',
      'end'
    ]);
  });

  it('highlights every flight under way', () => {
    expect(
      flightSummaries([
        flight(1, 'over'),
        flight(2, 'underway'),
        flight(3, 'underway'),
        flight(4, 'expected')
      ])
    ).toEqual([
      { generation: 1, state: 'over', highlighted: false },
      { generation: 2, state: 'underway', highlighted: true },
      { generation: 3, state: 'underway', highlighted: true },
      { generation: 4, state: 'expected', highlighted: false }
    ]);
  });

  it('highlights the next expected flight when none is under way', () => {
    expect(
      flightSummaries([
        flight(1, 'over'),
        flight(2, 'expected'),
        flight(3, 'expected')
      ])
    ).toEqual([
      { generation: 1, state: 'over', highlighted: false },
      { generation: 2, state: 'expected', highlighted: true },
      { generation: 3, state: 'expected', highlighted: false }
    ]);
  });

  it('highlights nothing when every flight is over', () => {
    expect(
      flightSummaries([flight(1, 'over'), flight(2, 'over')]).map(
        (item) => item.highlighted
      )
    ).toEqual([false, false]);
  });

  it('turns an unknown flight state into unknown without highlighting it', () => {
    expect(
      flightSummaries([
        flight(1, unknownValue('paused')),
        flight(2, 'expected')
      ])
    ).toEqual([
      { generation: 1, state: 'unknown', highlighted: false },
      { generation: 2, state: 'expected', highlighted: true }
    ]);
  });
});
