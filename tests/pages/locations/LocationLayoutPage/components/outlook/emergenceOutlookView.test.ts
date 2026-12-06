import { describe, expect, it } from 'vitest';

import {
  buildEmergenceOutlookView,
  type EmergenceOutlookView,
  type EmergenceWindowView
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/emergenceOutlookView';
import type {
  AnomalyOutlook,
  EmergenceThresholdOutlook,
  EmergenceWindow,
  Hemisphere,
  OutlookAttention
} from '../../../../../../src/types/Location/AnomalyOutlook';
import type { RemedyPurpose } from '../../../../../../src/types/Anomaly/Anomaly';
import {
  buildAnomalyOutlook,
  buildEmergenceWindow,
  buildOutlookRemedy,
  buildThresholdForecast,
  buildThresholdNoDate,
  buildThresholdReached,
  buildThresholdTypicalRange,
  buildThresholdTypicalRangeOpen,
  buildThresholdTypicalRangeWithoutEnd,
  buildUnavailableAnomalyOutlook,
  singleFlight,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

type AvailableView = Extract<EmergenceOutlookView, { kind: 'available' }>;

function availableView(outlook: AnomalyOutlook): AvailableView {
  const view = buildEmergenceOutlookView(outlook);
  if (view.kind !== 'available') throw new Error('Expected available view');
  return view;
}

function viewOfWindows(windows: readonly EmergenceWindow[]): AvailableView {
  return availableView(buildAnomalyOutlook({ emergenceWindows: windows }));
}

function singleWindowView(window: EmergenceWindow): EmergenceWindowView {
  const view = viewOfWindows([window]);
  const [first] = [...view.prominent, ...view.quiet, ...view.unrated];
  return first;
}

function thresholdsView(thresholds: readonly EmergenceThresholdOutlook[]) {
  return singleWindowView(
    buildEmergenceWindow({ flights: singleFlight(thresholds) })
  ).flights[0].thresholds;
}

function windowNamed(
  name: string,
  attention: OutlookAttention,
  slug = name.toLowerCase()
): EmergenceWindow {
  return buildEmergenceWindow({ name, slug, attention });
}

function names(windows: readonly EmergenceWindowView[]): string[] {
  return windows.map((window) => window.name);
}

describe('buildEmergenceOutlookView - availability', () => {
  it('returns the unavailable view without site coordinates', () => {
    expect(buildEmergenceOutlookView(buildUnavailableAnomalyOutlook())).toEqual(
      { kind: 'unavailable', reason: 'noSiteCoordinates' }
    );
  });

  it('turns an unknown unavailable reason into unknown', () => {
    const outlook = buildUnavailableAnomalyOutlook({
      reason: unknownValue('locationArchived')
    });

    expect(buildEmergenceOutlookView(outlook)).toEqual({
      kind: 'unavailable',
      reason: 'unknown'
    });
  });

  it('treats an unknown status as unavailable for an unknown reason', () => {
    const outlook = buildUnavailableAnomalyOutlook({
      status: unknownValue('pending')
    });

    expect(buildEmergenceOutlookView(outlook)).toEqual({
      kind: 'unavailable',
      reason: 'unknown'
    });
  });

  it('copies asOf', () => {
    const view = availableView(buildAnomalyOutlook({ asOf: '2026-12-06' }));

    expect(view.asOf).toBe('2026-12-06');
  });

  it.each<[string, Hemisphere, boolean]>([
    ['north', 'north', false],
    ['south', 'south', true],
    ['an unknown hemisphere', unknownValue('east'), false]
  ])(
    'flags the southern hemisphere only for south (%s)',
    (_label, hemisphere, southern) => {
      const view = availableView(buildAnomalyOutlook({ hemisphere }));

      expect(view.southernHemisphere).toBe(southern);
    }
  );
});

describe('buildEmergenceOutlookView - order and groups', () => {
  it('splits windows into prominent, quiet and unrated groups keeping every window', () => {
    const view = viewOfWindows([
      windowNamed('Trips', 'none'),
      windowNamed('Mosca', 'watch'),
      windowNamed('Oruga', unknownValue('later')),
      windowNamed('Gusano', 'soon'),
      windowNamed('Pulgón', 'now')
    ]);

    expect(names(view.prominent)).toEqual(['Pulgón', 'Gusano', 'Mosca']);
    expect(names(view.quiet)).toEqual(['Trips']);
    expect(names(view.unrated)).toEqual(['Oruga']);
    expect(view.unrated[0].attention).toBe('unknown');
    expect(
      view.prominent.length + view.quiet.length + view.unrated.length
    ).toBe(view.total);
    expect(view.total).toBe(5);
  });

  it('breaks ties by name ignoring case and accents, then by slug', () => {
    const view = viewOfWindows([
      windowNamed('Mosca', 'now'),
      windowNamed('araña', 'now', 'arana-b'),
      windowNamed('Ácaro', 'now'),
      windowNamed('Araña', 'now', 'arana-a')
    ]);

    expect(view.prominent.map((window) => window.slug)).toEqual([
      'ácaro',
      'arana-a',
      'arana-b',
      'mosca'
    ]);
  });

  it('copies the attention without deriving it from dates or degree days', () => {
    const window = singleWindowView(
      buildEmergenceWindow({
        attention: 'watch',
        flights: singleFlight([
          buildThresholdReached({ reachedAt: '2026-12-06' })
        ])
      })
    );

    expect(window.attention).toBe('watch');
  });
});

describe('buildEmergenceOutlookView - window fields', () => {
  it('copies the window fields as received', () => {
    const window = singleWindowView(
      buildEmergenceWindow({
        countFrom: '2026-03-01',
        started: false,
        accumulatedDegreeDays: 0,
        daysWithoutWeather: 3,
        approximate: true
      })
    );

    expect(window).toMatchObject({
      slug: 'pulgon-verde',
      name: 'Pulgón verde',
      scientificName: 'Myzus persicae',
      countFrom: '2026-03-01',
      started: false,
      accumulatedDegreeDays: 0,
      daysWithoutWeather: 3,
      approximate: true
    });
  });

  it('leaves the scientific name out when it is missing', () => {
    const window = singleWindowView(
      buildEmergenceWindow({ scientificName: undefined })
    );

    expect(window.scientificName).toBeUndefined();
  });
});

describe('buildEmergenceOutlookView - thresholds', () => {
  it('orders thresholds start, peak, end and unknown points last', () => {
    const thresholds = thresholdsView([
      buildThresholdReached({ point: unknownValue('late') }),
      buildThresholdTypicalRange({ point: 'end' }),
      buildThresholdReached({ point: 'start' }),
      buildThresholdForecast({ point: 'peak' })
    ]);

    expect(thresholds.map((threshold) => threshold.point)).toEqual([
      'start',
      'peak',
      'end',
      'unknown'
    ]);
  });

  it.each<[string, EmergenceThresholdOutlook, unknown]>([
    [
      'reached',
      buildThresholdReached({ reachedAt: '2026-12-03' }),
      { kind: 'reached', date: '2026-12-03' }
    ],
    [
      'forecast',
      buildThresholdForecast({ expectedAt: '2026-12-11' }),
      { kind: 'forecast', date: '2026-12-11' }
    ],
    [
      'range',
      buildThresholdTypicalRange({
        earliestAt: '2027-01-10',
        latestAt: '2027-01-24'
      }),
      { kind: 'range', earliest: '2027-01-10', latest: '2027-01-24' }
    ],
    [
      'rangeOpen',
      buildThresholdTypicalRangeOpen({
        earliestAt: '2027-02-01',
        latestAfter: '2027-12-05'
      }),
      { kind: 'rangeOpen', earliest: '2027-02-01', after: '2027-12-05' }
    ],
    [
      'noDate',
      buildThresholdNoDate('notReachedWithinYear'),
      { kind: 'noDate', reason: 'notReachedWithinYear' }
    ],
    [
      'noDate with an unknown reason',
      buildThresholdNoDate(unknownValue('stationOffline')),
      { kind: 'noDate', reason: 'unknown' }
    ],
    [
      'unknown state',
      buildThresholdReached({ state: unknownValue('skipped') }),
      { kind: 'unknown' }
    ],
    [
      'unknown projection kind',
      {
        ...buildThresholdForecast(),
        projection: {
          kind: unknownValue<'forecast'>('model'),
          expectedAt: '2026-12-11'
        }
      },
      { kind: 'unknown' }
    ],
    [
      'typical range without latestAt nor latestAfter',
      buildThresholdTypicalRangeWithoutEnd(),
      { kind: 'unknown' }
    ]
  ])('describes the %s situation', (_label, threshold, situation) => {
    const [view] = thresholdsView([threshold]);

    expect(view.situation).toEqual(situation);
  });

  it('copies the degree days and the approximate mark of each threshold', () => {
    const [view] = thresholdsView([
      buildThresholdReached({ degreeDays: 98.5, approximate: true })
    ]);

    expect(view).toMatchObject({ degreeDays: 98.5, approximate: true });
  });
});

describe('buildEmergenceOutlookView - remedies and unknown values', () => {
  it('keeps remedies in received order with normalized purposes', () => {
    const window = singleWindowView(
      buildEmergenceWindow({
        remedies: [
          buildOutlookRemedy({
            slug: 'b',
            name: 'B',
            purposes: ['preventive']
          }),
          buildOutlookRemedy({
            slug: 'a',
            name: 'A',
            purposes: ['curative', unknownValue<RemedyPurpose>('other')]
          })
        ]
      })
    );

    expect(window.remedies).toEqual([
      { slug: 'b', name: 'B', purposes: ['preventive'] },
      { slug: 'a', name: 'A', purposes: ['curative', 'unknown'] }
    ]);
  });

  it('confines unknown values to their own window without throwing', () => {
    const view = viewOfWindows([
      buildEmergenceWindow({
        slug: 'odd',
        name: 'Rara',
        attention: unknownValue('later'),
        flights: singleFlight([
          buildThresholdReached({ state: unknownValue('skipped') })
        ])
      }),
      buildEmergenceWindow({ slug: 'sane', name: 'Normal', attention: 'now' })
    ]);

    expect(view.prominent[0]).toMatchObject({
      slug: 'sane',
      attention: 'now'
    });
    expect(view.prominent[0].flights[0].thresholds).toEqual([
      expect.objectContaining({
        situation: expect.objectContaining({ kind: 'reached' })
      }),
      expect.objectContaining({
        situation: expect.objectContaining({ kind: 'forecast' })
      })
    ]);
    expect(view.unrated[0].flights[0].thresholds[0].situation).toEqual({
      kind: 'unknown'
    });
  });
});
