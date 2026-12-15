import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import type { InfectionEventView } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/infectionEventView';
import {
  describeInfectionEvent,
  describeInfectionTiming,
  describeSeasonMark,
  describeStripDay,
  describeStripLabel,
  describeWeatherRiskMissingWeather
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskTexts';
import type {
  WeatherRiskDayView,
  WeatherRiskStripView
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskStripView';
import type { WeatherRiskSeasonMark } from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskView';

const AS_OF = '2026-12-06';
const EXTREME_TIME_ZONES = ['Pacific/Kiritimati', 'Pacific/Pago_Pago'];

function event(
  overrides: Partial<InfectionEventView> = {}
): InfectionEventView {
  return {
    firstDay: '2026-12-05',
    requirementMetOn: '2026-12-06',
    lastDay: '2026-12-08',
    timing: 'underWay',
    requirementMetOnFirstDay: false,
    mayHaveStartedEarlier: false,
    mayContinue: false,
    ...overrides
  };
}

function day(overrides: Partial<WeatherRiskDayView> = {}): WeatherRiskDayView {
  return {
    date: AS_OF,
    dayOfMonth: 6,
    timeframe: 'today',
    inSeason: true,
    ...overrides
  };
}

describe('describeSeasonMark', () => {
  it.each<[WeatherRiskSeasonMark, string | undefined]>([
    ['current', 'En temporada: inspecciona'],
    ['pastOnly', 'Estuvo en temporada estos días: inspecciona'],
    ['none', 'Ninguno de los días mostrados está en temporada'],
    ['noDays', undefined]
  ])('describes the %s season mark', (mark, expected) => {
    expect(describeSeasonMark(mark)).toBe(expected);
  });
});

describe('describeInfectionTiming', () => {
  it.each<[InfectionEventView['timing'], string]>([
    ['ended', 'Terminaron el 8 de diciembre'],
    ['underWay', 'En curso'],
    ['expected', 'Previstas según la previsión del tiempo'],
    ['unknown', 'Momento no disponible']
  ])('labels the %s timing', (timing, expected) => {
    expect(describeInfectionTiming(event({ timing }), AS_OF)).toBe(expected);
  });

  it('labels an ended event with the year when it differs', () => {
    expect(
      describeInfectionTiming(
        event({ timing: 'ended', lastDay: '2025-12-30' }),
        AS_OF
      )
    ).toBe('Terminaron el 30 de diciembre de 2025');
  });
});

describe('describeInfectionEvent', () => {
  it('describes the first day, the consecutive days and the last day', () => {
    expect(describeInfectionEvent(event(), AS_OF)).toBe(
      'Desde el 5 de diciembre; días seguidos necesarios el 6 de diciembre (hoy); hasta el 8 de diciembre.'
    );
  });

  it('says the first day only once when it already has the consecutive days', () => {
    expect(
      describeInfectionEvent(
        event({
          firstDay: AS_OF,
          requirementMetOn: AS_OF,
          requirementMetOnFirstDay: true
        }),
        AS_OF
      )
    ).toBe(
      'Desde el 6 de diciembre, ya con los días seguidos necesarios (hoy); hasta el 8 de diciembre.'
    );
  });

  it('warns that the event may have started earlier or may continue later', () => {
    expect(
      describeInfectionEvent(
        event({
          firstDay: '2026-11-29',
          requirementMetOn: '2026-11-30',
          lastDay: '2026-12-21',
          mayHaveStartedEarlier: true,
          mayContinue: true
        }),
        AS_OF
      )
    ).toBe(
      'Desde el 29 de noviembre (pudo empezar antes); días seguidos necesarios el 30 de noviembre (hace 6 días); hasta el 21 de diciembre (puede seguir después).'
    );
  });

  it.each([
    ['2026-12-07', 'mañana'],
    ['2026-12-09', 'dentro de 3 días'],
    ['2026-12-05', 'hace 1 día'],
    ['2026-12-02', 'hace 4 días']
  ])('tells how far %s is from today', (requirementMetOn, distance) => {
    expect(
      describeInfectionEvent(
        event({ firstDay: '2026-12-01', requirementMetOn }),
        AS_OF
      )
    ).toContain(`(${distance})`);
  });

  it('adds the year to the days of another year', () => {
    expect(
      describeInfectionEvent(
        event({
          firstDay: '2026-12-30',
          requirementMetOn: '2026-12-31',
          lastDay: '2027-01-02'
        }),
        AS_OF
      )
    ).toBe(
      'Desde el 30 de diciembre; días seguidos necesarios el 31 de diciembre (dentro de 25 días); hasta el 2 de enero de 2027.'
    );
  });
});

describe('describeStripLabel', () => {
  it('names the first and the last day of the strip', () => {
    const strip: WeatherRiskStripView = {
      days: [],
      firstDate: '2026-11-29',
      firstWeekday: 7,
      lastDate: '2026-12-21'
    };

    expect(describeStripLabel(strip, AS_OF)).toBe(
      'Días del 29 de noviembre al 21 de diciembre'
    );
  });

  it('adds the year to the days of another year', () => {
    const strip: WeatherRiskStripView = {
      days: [],
      firstDate: '2026-12-24',
      firstWeekday: 4,
      lastDate: '2027-01-15'
    };

    expect(describeStripLabel(strip, '2026-12-31')).toBe(
      'Días del 24 de diciembre al 15 de enero de 2027'
    );
  });
});

describe('describeStripDay', () => {
  it.each<[Partial<WeatherRiskDayView>, string]>([
    [
      { date: '2026-12-05', timeframe: 'past', infection: 'met' },
      '5 de diciembre, pasado: en temporada, cumple los criterios.'
    ],
    [
      { infection: 'notMet', inSeason: false },
      '6 de diciembre, hoy: fuera de temporada, no cumple los criterios.'
    ],
    [
      {
        date: '2026-12-07',
        timeframe: 'forecast',
        infection: 'withoutWeather'
      },
      '7 de diciembre, previsión: en temporada, sin datos del tiempo.'
    ],
    [
      { infection: 'unknown' },
      '6 de diciembre, hoy: en temporada, estado de los criterios no disponible.'
    ],
    [{}, '6 de diciembre, hoy: en temporada.']
  ])('describes the day %j', (overrides, expected) => {
    expect(describeStripDay(day(overrides), AS_OF)).toBe(expected);
  });

  it('tells when the day is inside infection conditions', () => {
    expect(
      describeStripDay(
        day({ infection: 'met', eventPosition: 'middle' }),
        AS_OF
      )
    ).toBe(
      '6 de diciembre, hoy: en temporada, cumple los criterios, dentro de unas condiciones de infección.'
    );
  });

  it('tells when a day without criteria is inside infection conditions', () => {
    expect(describeStripDay(day({ eventPosition: 'single' }), AS_OF)).toBe(
      '6 de diciembre, hoy: en temporada, dentro de unas condiciones de infección.'
    );
  });

  it('adds the year to a day of another year', () => {
    expect(
      describeStripDay(
        day({ date: '2027-01-01', timeframe: 'forecast', dayOfMonth: 1 }),
        '2026-12-31'
      )
    ).toBe('1 de enero de 2027, previsión: en temporada.');
  });
});

describe('describeWeatherRiskMissingWeather', () => {
  it.each<[number, boolean, string]>([
    [
      1,
      true,
      'Faltan datos del tiempo de 1 día: ese día podría estar en temporada o haber condiciones de infección que no se ven.'
    ],
    [
      3,
      true,
      'Faltan datos del tiempo de 3 días: en esos días podría estar en temporada o haber condiciones de infección que no se ven.'
    ],
    [
      1,
      false,
      'Faltan datos del tiempo de 1 día: ese día podría estar en temporada sin que se vea.'
    ],
    [
      3,
      false,
      'Faltan datos del tiempo de 3 días: en esos días podría estar en temporada sin que se vea.'
    ]
  ])(
    'warns about %i days without weather (criteria: %s)',
    (count, hasCriteria, expected) => {
      expect(describeWeatherRiskMissingWeather(count, hasCriteria)).toBe(
        expected
      );
    }
  );
});

describe.each(EXTREME_TIME_ZONES)('weather risk texts in %s', (timeZone) => {
  let previousTimeZone: string | undefined;

  beforeEach(() => {
    previousTimeZone = process.env.TZ;
    process.env.TZ = timeZone;
    vi.resetModules();
  });

  afterEach(() => {
    if (previousTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimeZone;
  });

  it('describes an infection event without shifting it across time zones', async () => {
    await import('../../../../../../src/i18n/messages/anomalyOutlook');
    const texts =
      await import('../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskTexts');

    expect(texts.describeInfectionEvent(event(), AS_OF)).toBe(
      'Desde el 5 de diciembre; días seguidos necesarios el 6 de diciembre (hoy); hasta el 8 de diciembre.'
    );
  });

  it('describes infection timing without shifting it across time zones', async () => {
    await import('../../../../../../src/i18n/messages/anomalyOutlook');
    const texts =
      await import('../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskTexts');

    expect(
      texts.describeInfectionTiming(event({ timing: 'ended' }), AS_OF)
    ).toBe('Terminaron el 8 de diciembre');
  });

  it('describes a strip day without shifting it across time zones', async () => {
    await import('../../../../../../src/i18n/messages/anomalyOutlook');
    const texts =
      await import('../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskTexts');

    expect(texts.describeStripDay(day(), AS_OF)).toBe(
      '6 de diciembre, hoy: en temporada.'
    );
  });
});
