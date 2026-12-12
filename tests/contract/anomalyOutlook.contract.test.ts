import { describe, expect, it } from 'vitest';

import type {
  AnomalyOutlook,
  EmergenceThresholdOutlook
} from '../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildEmergenceFlight,
  buildEmergenceWindow,
  buildInfectionEvent,
  buildSeasonOnlyWeatherRiskEntry,
  buildThresholdForecast,
  buildThresholdNoDate,
  buildThresholdReached,
  buildThresholdTypicalRange,
  buildThresholdTypicalRangeOpen,
  buildUnavailableAnomalyOutlook,
  buildWeatherRiskDay,
  buildWeatherRiskDays,
  buildWeatherRiskEntry,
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

function riskWithEveryEventTiming(): AnomalyOutlook {
  return buildAnomalyOutlook({
    weatherRisks: [
      buildWeatherRiskEntry({
        attention: 'now',
        days: buildWeatherRiskDays({
          day: { infection: 'notMet' },
          byDate: {
            '2026-11-30': { infection: 'met' },
            '2026-12-01': { infection: 'met' },
            '2026-12-05': { infection: 'met' },
            '2026-12-06': { infection: 'met' },
            '2026-12-10': { infection: 'met' }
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
      })
    ]
  });
}

function riskWithoutForecast(): AnomalyOutlook {
  return buildAnomalyOutlook({
    weatherRisks: [
      buildWeatherRiskEntry({
        daysWithoutWeather: 16,
        days: [
          ...buildWeatherRiskDays({
            forecastDays: 0,
            day: { infection: 'notMet' }
          }),
          ...buildWeatherRiskDays({
            pastDays: 0,
            day: { infection: 'withoutWeather' }
          })
        ]
      })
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
    ],
    ['a weather risk with every event timing', riskWithEveryEventTiming()],
    [
      'a season-only weather risk',
      buildAnomalyOutlook({ weatherRisks: [buildSeasonOnlyWeatherRiskEntry()] })
    ],
    ['a weather risk without forecast', riskWithoutForecast()],
    [
      'an outlook without weather risks',
      buildAnomalyOutlook({ weatherRisks: [] })
    ],
    [
      'approximate southern weather risks',
      buildAnomalyOutlook({
        hemisphere: 'south',
        weatherRisks: [
          buildWeatherRiskEntry({ approximate: true }),
          buildSeasonOnlyWeatherRiskEntry({ approximate: true })
        ]
      })
    ]
  ])('validates %s', (_label, outlook) => {
    expect(validateSchema('AnomalyOutlook', outlook)).toEqual([]);
  });

  it.each([
    [
      'favourable conditions instead of weather risks',
      'AnomalyOutlook',
      () => {
        const { weatherRisks, ...outlook } = buildAnomalyOutlook({
          weatherRisks: [buildWeatherRiskEntry()]
        });
        return { ...outlook, favourableConditions: weatherRisks };
      }
    ],
    [
      'stretches instead of infection events',
      'WeatherRiskEntry',
      () => {
        const { infectionEvents, ...entry } = buildWeatherRiskEntry();
        return {
          ...entry,
          consecutiveDays: 2,
          stretches: infectionEvents
        };
      }
    ],
    [
      'a favourable state instead of the season',
      'WeatherRiskDay',
      () => ({ date: buildWeatherRiskDay().date, state: 'favourable' })
    ],
    [
      'thresholds instead of flights',
      'EmergenceWindow',
      () => {
        const { flights, ...window } = buildEmergenceWindow();
        return { ...window, thresholds: flights[0].thresholds };
      }
    ]
  ])('rejects legacy schema with %s', (_label, schema, buildPayload) => {
    expect(validateSchema(schema, buildPayload())).not.toEqual([]);
  });
});
