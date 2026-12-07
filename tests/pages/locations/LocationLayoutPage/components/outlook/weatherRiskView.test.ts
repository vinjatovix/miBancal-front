import { describe, expect, it } from 'vitest';

import {
  buildWeatherRiskSectionView,
  type WeatherRiskEntryView,
  type WeatherRiskSectionView
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskView';
import type {
  AnomalyOutlook,
  Hemisphere,
  OutlookAttention,
  WeatherRiskEntry
} from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildInfectionEvent,
  buildOutlookRemedy,
  buildSeasonOnlyWeatherRiskEntry,
  buildUnavailableAnomalyOutlook,
  buildWeatherRiskDay,
  buildWeatherRiskDays,
  buildWeatherRiskEntry,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const AS_OF = '2026-12-06';

function sectionOf(outlook: AnomalyOutlook): WeatherRiskSectionView {
  const view = buildWeatherRiskSectionView(outlook);
  if (view === null) throw new Error('Expected a section');
  return view;
}

function sectionOfRisks(
  weatherRisks: readonly WeatherRiskEntry[]
): WeatherRiskSectionView {
  return sectionOf(buildAnomalyOutlook({ weatherRisks }));
}

function entryOf(overrides: Partial<WeatherRiskEntry>): WeatherRiskEntryView {
  const view = sectionOfRisks([buildWeatherRiskEntry(overrides)]);
  const [entry] = [...view.prominent, ...view.quiet, ...view.unrated];
  return entry;
}

function slugs(entries: readonly WeatherRiskEntryView[]): string[] {
  return entries.map((entry) => entry.slug);
}

function risk(
  slug: string,
  name: string,
  attention: OutlookAttention
): WeatherRiskEntry {
  return buildWeatherRiskEntry({ slug, name, attention });
}

describe('buildWeatherRiskSectionView', () => {
  it('is null when the outlook is unavailable', () => {
    expect(
      buildWeatherRiskSectionView(buildUnavailableAnomalyOutlook())
    ).toBeNull();
  });

  it('keeps the reference day and counts every entry', () => {
    const view = sectionOfRisks([
      risk('a', 'A', 'now'),
      risk('b', 'B', 'none'),
      risk('c', 'C', unknownValue('later'))
    ]);

    expect(view.asOf).toBe(AS_OF);
    expect(view.total).toBe(3);
  });

  it('groups and orders the entries by attention, name and slug', () => {
    const view = sectionOfRisks([
      risk('vigilar', 'Vigilar', 'watch'),
      risk('desconocida', 'Desconocida', unknownValue('later')),
      risk('botrytis', 'Botrytis', 'none'),
      risk('pronto', 'Pronto', 'soon'),
      risk('acaro', 'ácaro', 'none'),
      risk('ahora', 'Ahora', 'now')
    ]);

    expect(slugs(view.prominent)).toEqual(['ahora', 'pronto', 'vigilar']);
    expect(slugs(view.quiet)).toEqual(['acaro', 'botrytis']);
    expect(slugs(view.unrated)).toEqual(['desconocida']);
    expect(view.unrated[0].attention).toBe('unknown');
  });

  it('never recalculates the attention sent by the server', () => {
    const view = sectionOfRisks([
      buildWeatherRiskEntry({
        slug: 'en-curso',
        name: 'En curso',
        attention: 'none',
        days: buildWeatherRiskDays({
          day: { infection: 'notMet' },
          byDate: {
            '2026-12-05': { infection: 'met' },
            '2026-12-06': { infection: 'met' },
            '2026-12-07': { infection: 'met' },
            '2026-12-08': { infection: 'met' }
          }
        }),
        infectionEvents: [buildInfectionEvent({ timing: 'underWay' })]
      }),
      buildWeatherRiskEntry({
        slug: 'fuera-de-temporada',
        name: 'Fuera de temporada',
        attention: 'now',
        days: buildWeatherRiskDays({
          day: { inSeason: false, infection: 'notMet' }
        })
      })
    ]);

    expect(slugs(view.prominent)).toEqual(['fuera-de-temporada']);
    expect(slugs(view.quiet)).toEqual(['en-curso']);
  });

  it('keeps the header data and normalises the category', () => {
    expect(entryOf({})).toMatchObject({
      slug: 'mildiu-de-la-vid',
      name: 'Mildiu de la vid',
      scientificName: 'Plasmopara viticola',
      category: 'disease',
      approximate: false,
      daysWithoutWeather: 0
    });
    expect(entryOf({ category: 'pest' }).category).toBe('pest');
    expect(entryOf({ category: unknownValue('virus') }).category).toBe(
      'unknown'
    );
  });

  it('leaves the scientific name out when the entry has none', () => {
    const view = sectionOfRisks([buildSeasonOnlyWeatherRiskEntry()]);

    expect(view.prominent[0].scientificName).toBeUndefined();
  });

  it.each([
    ['every day has an infection state', buildWeatherRiskEntry(), true],
    ['no day has an infection state', buildSeasonOnlyWeatherRiskEntry(), false],
    ['there are no days', buildWeatherRiskEntry({ days: [] }), false],
    [
      'only some days have an infection state',
      buildSeasonOnlyWeatherRiskEntry({
        days: buildWeatherRiskDays({
          byDate: { [AS_OF]: { infection: 'met' } }
        })
      }),
      true
    ]
  ])(
    'knows whether the entry has criteria when %s',
    (_label, entry, expected) => {
      expect(sectionOfRisks([entry]).prominent[0].hasCriteria).toBe(expected);
    }
  );

  describe('season mark', () => {
    it.each([
      [
        'current when today is in season',
        buildWeatherRiskDays({
          day: { inSeason: false },
          byDate: { [AS_OF]: { inSeason: true } }
        }),
        'current'
      ],
      [
        'current when only one forecast day is in season',
        buildWeatherRiskDays({
          day: { inSeason: false },
          byDate: { '2026-12-20': { inSeason: true } }
        }),
        'current'
      ],
      [
        'past only when only past days are in season',
        buildWeatherRiskDays({
          day: { inSeason: false },
          byDate: { '2026-12-01': { inSeason: true } }
        }),
        'pastOnly'
      ],
      [
        'none when no day is in season',
        buildWeatherRiskDays({ day: { inSeason: false } }),
        'none'
      ],
      ['noDays without days', [], 'noDays']
    ])('is %s', (_label, days, expected) => {
      expect(entryOf({ days }).seasonMark).toBe(expected);
    });

    it('is calculated even when the strip is missing the reference day', () => {
      const days = [
        buildWeatherRiskDay({ date: '2026-12-01', inSeason: true }),
        buildWeatherRiskDay({ date: '2026-12-02', inSeason: false })
      ];

      const entry = entryOf({ days });

      expect(entry.strip).toBeNull();
      expect(entry.seasonMark).toBe('pastOnly');
    });
  });

  describe('forecast without weather', () => {
    it.each([
      [
        'true when every day from today has no weather',
        () => [
          ...buildWeatherRiskDays({
            forecastDays: 0,
            day: { infection: 'notMet' }
          }),
          ...buildWeatherRiskDays({
            pastDays: 0,
            day: { infection: 'withoutWeather' }
          })
        ],
        true
      ],
      [
        'false when some day from today has weather',
        () =>
          buildWeatherRiskDays({
            day: { infection: 'withoutWeather' },
            byDate: { '2026-12-20': { infection: 'notMet' } }
          }),
        false
      ],
      [
        'false without days from today',
        () =>
          buildWeatherRiskDays({
            forecastDays: 0,
            day: { infection: 'withoutWeather' }
          }),
        false
      ]
    ])('is %s', (_label, getDays, expected) => {
      expect(entryOf({ days: getDays() }).forecastWithoutWeather).toBe(
        expected
      );
    });

    it('is false without criteria', () => {
      expect(
        sectionOfRisks([buildSeasonOnlyWeatherRiskEntry()]).prominent[0]
          .forecastWithoutWeather
      ).toBe(false);
    });
  });

  it('builds the strip and the events of each entry', () => {
    const entry = entryOf({
      infectionEvents: [buildInfectionEvent({ timing: 'underWay' })]
    });

    expect(entry.strip?.days).toHaveLength(23);
    expect(entry.strip?.days.find((day) => day.date === AS_OF)).toMatchObject({
      timeframe: 'today',
      eventPosition: 'middle'
    });
    expect(entry.events.shown.map((event) => event.timing)).toEqual([
      'underWay'
    ]);
  });

  it('has no events and no reason without criteria', () => {
    const view = sectionOfRisks([buildSeasonOnlyWeatherRiskEntry()]);

    expect(view.prominent[0].events).toEqual({ shown: [], folded: [] });
  });

  it('keeps the remedies in the received order with normalised purposes', () => {
    const entry = entryOf({
      remedies: [
        buildOutlookRemedy({ slug: 'cobre', name: 'Cobre' }),
        buildOutlookRemedy({
          slug: 'azufre',
          name: 'Azufre',
          purposes: ['curative', unknownValue('systemic')]
        })
      ]
    });

    expect(entry.remedies).toEqual([
      { slug: 'cobre', name: 'Cobre', purposes: ['preventive'] },
      { slug: 'azufre', name: 'Azufre', purposes: ['curative', 'unknown'] }
    ]);
  });

  it.each([
    [
      'an exact entry with criteria',
      [buildWeatherRiskEntry()],
      { anyApproximate: false, anySeasonOnly: false, anyWithCriteria: true }
    ],
    [
      'an approximate season-only entry',
      [buildSeasonOnlyWeatherRiskEntry({ approximate: true })],
      { anyApproximate: true, anySeasonOnly: true, anyWithCriteria: false }
    ],
    [
      'an exact season-only entry and an approximate entry with criteria',
      [
        buildSeasonOnlyWeatherRiskEntry(),
        buildWeatherRiskEntry({ approximate: true })
      ],
      { anyApproximate: true, anySeasonOnly: true, anyWithCriteria: true }
    ],
    [
      'no entries',
      [],
      { anyApproximate: false, anySeasonOnly: false, anyWithCriteria: false }
    ]
  ])('summarises a section with %s', (_label, weatherRisks, expected) => {
    expect(sectionOfRisks(weatherRisks)).toMatchObject(expected);
  });

  it.each<[Hemisphere, boolean]>([
    ['south', true],
    ['north', false],
    [unknownValue('equator'), false]
  ])('marks the %s hemisphere as southern: %s', (hemisphere, expected) => {
    expect(
      sectionOf(buildAnomalyOutlook({ hemisphere })).southernHemisphere
    ).toBe(expected);
  });
});
