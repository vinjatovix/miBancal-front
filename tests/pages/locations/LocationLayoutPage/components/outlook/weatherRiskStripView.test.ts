import { describe, expect, it } from 'vitest';

import {
  buildWeatherRiskStrip,
  timeframeOf,
  type WeatherRiskStripView
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskStripView';
import type {
  InfectionDayState,
  InfectionEvent,
  WeatherRiskDay
} from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildInfectionEvent,
  buildWeatherRiskDay,
  buildWeatherRiskDays,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const AS_OF = '2026-12-06';

function stripOf(
  days: readonly WeatherRiskDay[],
  events: readonly InfectionEvent[] = [],
  asOf = AS_OF
): WeatherRiskStripView {
  const strip = buildWeatherRiskStrip(days, events, asOf);
  if (strip === null) throw new Error('Expected a strip');
  return strip;
}

function dayOf(strip: WeatherRiskStripView, date: string) {
  const day = strip.days.find((candidate) => candidate.date === date);
  if (!day) throw new Error(`Expected the day ${date}`);
  return day;
}

describe('timeframeOf', () => {
  it.each([
    ['2026-12-05', AS_OF, 'past'],
    [AS_OF, AS_OF, 'today'],
    ['2026-12-07', AS_OF, 'forecast'],
    ['2027-01-01', '2026-12-31', 'forecast'],
    ['2026-12-31', '2027-01-01', 'past']
  ])('places %s relative to %s as %s', (date, asOf, expected) => {
    expect(timeframeOf(date, asOf)).toBe(expected);
  });
});

describe('buildWeatherRiskStrip', () => {
  it.each([
    ['without days', []],
    [
      'when no day is the reference day',
      buildWeatherRiskDays().filter((day) => day.date !== AS_OF)
    ]
  ])('is null %s', (_label, days) => {
    expect(buildWeatherRiskStrip(days, [], AS_OF)).toBeNull();
  });

  it('keeps every received day in the received order', () => {
    const days = buildWeatherRiskDays();

    const strip = stripOf(days);

    expect(strip.days.map((day) => day.date)).toEqual(
      days.map((day) => day.date)
    );
    expect(strip.days).toHaveLength(23);
    expect(strip.firstDate).toBe('2026-11-29');
    expect(strip.lastDate).toBe('2026-12-21');
  });

  it.each([
    ['2026-12-06', 7],
    ['2026-12-07', 1],
    ['2026-12-10', 4]
  ])(
    'tells the weekday of the first day when the reference day is %s',
    (asOf, expected) => {
      const strip = stripOf(buildWeatherRiskDays({ asOf }), [], asOf);

      expect(strip.firstWeekday).toBe(expected);
    }
  );

  it('keeps only the received days when the forecast is shorter', () => {
    const strip = stripOf(buildWeatherRiskDays({ forecastDays: 3 }));

    expect(strip.days).toHaveLength(10);
    expect(strip.lastDate).toBe('2026-12-08');
  });

  it.each([
    ['2026-12-01', { dayOfMonth: 1, inSeason: false }],
    ['2026-12-21', { dayOfMonth: 21, inSeason: true }]
  ])('reads day of month and season for %s', (date, expected) => {
    const strip = stripOf(
      buildWeatherRiskDays({ byDate: { '2026-12-01': { inSeason: false } } })
    );

    expect(dayOf(strip, date)).toMatchObject(expected);
  });

  it.each([
    ['2026-12-05', 'past'],
    [AS_OF, 'today'],
    ['2026-12-07', 'forecast']
  ] as const)('places %s in %s', (date, expected) => {
    const strip = stripOf(buildWeatherRiskDays());

    expect(dayOf(strip, date).timeframe).toBe(expected);
  });

  it('places the days across a new year', () => {
    const strip = stripOf(
      buildWeatherRiskDays({ asOf: '2026-12-31' }),
      [],
      '2026-12-31'
    );

    expect(dayOf(strip, '2027-01-01')).toMatchObject({
      dayOfMonth: 1,
      timeframe: 'forecast'
    });
  });

  it.each<InfectionDayState>(['met', 'notMet', 'withoutWeather'])(
    'keeps the infection state %s',
    (infection) => {
      const strip = stripOf(buildWeatherRiskDays({ day: { infection } }));

      expect(dayOf(strip, AS_OF).infection).toBe(infection);
    }
  );

  it('turns an unknown infection state into unknown', () => {
    const strip = stripOf(
      buildWeatherRiskDays({
        byDate: { [AS_OF]: { infection: unknownValue('partial') } }
      })
    );

    expect(dayOf(strip, AS_OF).infection).toBe('unknown');
  });

  it('leaves the infection state out when the day has none', () => {
    const strip = stripOf([buildWeatherRiskDay()]);

    expect(strip.days[0]).not.toHaveProperty('infection');
  });

  it('marks a one-day event as single', () => {
    const strip = stripOf(buildWeatherRiskDays(), [
      buildInfectionEvent({
        firstDay: AS_OF,
        requirementMetOn: AS_OF,
        lastDay: AS_OF
      })
    ]);

    expect(dayOf(strip, AS_OF).eventPosition).toBe('single');
    expect(dayOf(strip, '2026-12-05')).not.toHaveProperty('eventPosition');
    expect(dayOf(strip, '2026-12-07')).not.toHaveProperty('eventPosition');
  });

  it('marks the start, middle and end of a three-day event', () => {
    const strip = stripOf(buildWeatherRiskDays(), [
      buildInfectionEvent({
        firstDay: '2026-12-05',
        requirementMetOn: '2026-12-06',
        lastDay: '2026-12-07'
      })
    ]);

    expect(dayOf(strip, '2026-12-05').eventPosition).toBe('start');
    expect(dayOf(strip, AS_OF).eventPosition).toBe('middle');
    expect(dayOf(strip, '2026-12-07').eventPosition).toBe('end');
  });

  it('keeps two adjacent events apart', () => {
    const strip = stripOf(buildWeatherRiskDays(), [
      buildInfectionEvent({
        firstDay: '2026-12-04',
        requirementMetOn: '2026-12-04',
        lastDay: '2026-12-05'
      }),
      buildInfectionEvent({
        firstDay: AS_OF,
        requirementMetOn: AS_OF,
        lastDay: AS_OF
      })
    ]);

    expect(dayOf(strip, '2026-12-05').eventPosition).toBe('end');
    expect(dayOf(strip, AS_OF).eventPosition).toBe('single');
  });

  it('leaves a met day outside every event without a position', () => {
    const strip = stripOf(
      buildWeatherRiskDays({
        day: { infection: 'notMet' },
        byDate: { '2026-12-10': { infection: 'met' } }
      })
    );

    expect(dayOf(strip, '2026-12-10')).not.toHaveProperty('eventPosition');
  });
});
