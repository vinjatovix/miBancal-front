import { describe, expect, it } from 'vitest';

import type {
  AnomalyOutlook,
  EmergenceThresholdOutlook
} from '../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildEmergenceFlight,
  buildEmergenceWindow,
  buildThresholdForecast,
  buildThresholdNoDate,
  buildThresholdReached,
  buildThresholdTypicalRange,
  buildThresholdTypicalRangeOpen,
  buildUnavailableAnomalyOutlook,
  singleFlight
} from '../fixtures/locations/buildAnomalyOutlook';
import { validateRequest, validateSchema } from './openApiContract';

const LOCATION_ID = '11111111-1111-4111-8111-111111111111';

function outlookWithThreshold(
  threshold: EmergenceThresholdOutlook
): AnomalyOutlook {
  return buildAnomalyOutlook({
    emergenceWindows: [
      buildEmergenceWindow({ flights: singleFlight([threshold]) })
    ]
  });
}

describe('Anomaly outlook OpenAPI contract', () => {
  it('declares the anomaly outlook request without query parameters', () => {
    expect(
      validateRequest('get', `/api/v1/locations/${LOCATION_ID}/anomaly-outlook`)
    ).toEqual([]);
  });

  it.each<[string, AnomalyOutlook]>([
    ['an available northern outlook', buildAnomalyOutlook()],
    [
      'an available southern outlook',
      buildAnomalyOutlook({
        hemisphere: 'south',
        emergenceWindows: [buildEmergenceWindow({ approximate: true })]
      })
    ],
    ['an unavailable outlook', buildUnavailableAnomalyOutlook()],
    ['a reached threshold', outlookWithThreshold(buildThresholdReached())],
    ['a forecast threshold', outlookWithThreshold(buildThresholdForecast())],
    [
      'a typical range with latestAt',
      outlookWithThreshold(buildThresholdTypicalRange())
    ],
    [
      'a typical range with latestAfter',
      outlookWithThreshold(buildThresholdTypicalRangeOpen())
    ],
    [
      'a threshold without date for incomplete weather history',
      outlookWithThreshold(buildThresholdNoDate('weatherHistoryIncomplete'))
    ],
    [
      'a threshold without date for missing typical temperatures',
      outlookWithThreshold(
        buildThresholdNoDate('typicalTemperaturesUnavailable')
      )
    ],
    [
      'a threshold without date when not reached within a year',
      outlookWithThreshold(buildThresholdNoDate('notReachedWithinYear'))
    ],
    [
      'a window with one flight in each state',
      buildAnomalyOutlook({
        emergenceWindows: [
          buildEmergenceWindow({
            flights: [
              buildEmergenceFlight({
                generation: 1,
                state: 'over',
                thresholds: [
                  buildThresholdReached({ point: 'start' }),
                  buildThresholdReached({
                    point: 'end',
                    degreeDays: 560,
                    reachedAt: '2026-06-01'
                  })
                ]
              }),
              buildEmergenceFlight({ generation: 2, state: 'underway' }),
              buildEmergenceFlight({
                generation: 3,
                state: 'expected',
                thresholds: [buildThresholdTypicalRange({ point: 'start' })]
              })
            ]
          })
        ]
      })
    ],
    [
      'a window without remedies',
      buildAnomalyOutlook({
        emergenceWindows: [buildEmergenceWindow({ remedies: [] })]
      })
    ],
    [
      'a window whose count has not started',
      buildAnomalyOutlook({
        emergenceWindows: [
          buildEmergenceWindow({
            started: false,
            countFrom: '2027-01-01',
            accumulatedDegreeDays: 0
          })
        ]
      })
    ]
  ])('validates %s', (_label, outlook) => {
    expect(validateSchema('AnomalyOutlook', outlook)).toEqual([]);
  });

  it('rejects a window that still sends thresholds instead of flights', () => {
    const { flights, ...window } = buildEmergenceWindow();
    const legacyWindow = { ...window, thresholds: flights[0].thresholds };

    expect(validateSchema('EmergenceWindow', legacyWindow)).not.toEqual([]);
  });
});
