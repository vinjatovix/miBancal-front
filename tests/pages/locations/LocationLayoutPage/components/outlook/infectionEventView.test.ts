import { describe, expect, it } from 'vitest';

import {
  buildInfectionEventsView,
  type InfectionEventsView
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/infectionEventView';
import {
  buildWeatherRiskStrip,
  type WeatherRiskStripView
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/weatherRiskStripView';
import type {
  InfectionEvent,
  WeatherRiskDay
} from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildInfectionEvent,
  buildWeatherRiskDays,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const AS_OF = '2026-12-06';
const DAYS = buildWeatherRiskDays({ day: { infection: 'notMet' } });

function stripOf(days: readonly WeatherRiskDay[]): WeatherRiskStripView {
  const strip = buildWeatherRiskStrip(days, [], AS_OF);
  if (strip === null) throw new Error('Expected a strip');
  return strip;
}

function eventsView(
  events: readonly InfectionEvent[],
  days: readonly WeatherRiskDay[] = DAYS
): InfectionEventsView {
  return buildInfectionEventsView({
    events,
    days,
    strip: stripOf(days),
    hasCriteria: true
  });
}

function ended(firstDay: string, lastDay: string): InfectionEvent {
  return buildInfectionEvent({
    firstDay,
    requirementMetOn: lastDay,
    lastDay,
    timing: 'ended'
  });
}

function firstDays(events: InfectionEventsView['shown']): string[] {
  return events.map((event) => event.firstDay);
}

describe('buildInfectionEventsView', () => {
  it('keeps the dates and normalises the timing', () => {
    const view = eventsView([
      buildInfectionEvent(),
      buildInfectionEvent({
        firstDay: '2026-12-10',
        requirementMetOn: '2026-12-11',
        lastDay: '2026-12-11',
        timing: unknownValue('paused')
      })
    ]);

    expect(view.shown[0]).toMatchObject({
      firstDay: '2026-12-05',
      requirementMetOn: '2026-12-06',
      lastDay: '2026-12-08',
      timing: 'underWay'
    });
    expect(view.shown[1].timing).toBe('unknown');
  });

  it.each([
    ['2026-12-05', true],
    ['2026-12-06', false],
    ['2026-12-08', false]
  ])(
    'tells whether the consecutive days are met on the first day when they are met on %s',
    (requirementMetOn, expected) => {
      const [event] = eventsView([
        buildInfectionEvent({ requirementMetOn })
      ]).shown;

      expect(event.requirementMetOnFirstDay).toBe(expected);
    }
  );

  it.each([
    [
      'touches the first day of the strip',
      buildInfectionEvent({
        firstDay: '2026-11-29',
        requirementMetOn: '2026-11-30',
        lastDay: '2026-12-01',
        timing: 'underWay'
      }),
      { mayHaveStartedEarlier: true, mayContinue: false }
    ],
    [
      'touches the last day of the strip',
      buildInfectionEvent({
        firstDay: '2026-12-19',
        requirementMetOn: '2026-12-20',
        lastDay: '2026-12-21',
        timing: 'expected'
      }),
      { mayHaveStartedEarlier: false, mayContinue: true }
    ]
  ])('tells when an event %s', (_label, infectionEvent, expected) => {
    const [eventView] = eventsView([infectionEvent]).shown;

    expect(eventView).toMatchObject(expected);
  });

  it('never claims an edge without a strip', () => {
    const view = buildInfectionEventsView({
      events: [
        buildInfectionEvent({
          firstDay: '2026-11-29',
          requirementMetOn: '2026-11-30',
          lastDay: '2026-12-21'
        })
      ],
      days: DAYS,
      strip: null,
      hasCriteria: true
    });

    expect(view.shown[0]).toMatchObject({
      mayHaveStartedEarlier: false,
      mayContinue: false
    });
  });

  it('shows the current, expected and unknown events and folds the ended ones', () => {
    const view = eventsView([
      ended('2026-11-30', '2026-12-01'),
      buildInfectionEvent({ firstDay: '2026-12-05', timing: 'underWay' }),
      ended('2026-12-02', '2026-12-03'),
      buildInfectionEvent({ firstDay: '2026-12-10', timing: 'expected' }),
      buildInfectionEvent({
        firstDay: '2026-12-15',
        timing: unknownValue('paused')
      })
    ]);

    expect(firstDays(view.shown)).toEqual([
      '2026-12-05',
      '2026-12-10',
      '2026-12-15'
    ]);
    expect(firstDays(view.folded)).toEqual(['2026-11-30', '2026-12-02']);
    expect(view).not.toHaveProperty('noEventsReason');
  });

  it('shows the latest ended event when every event has ended', () => {
    const view = eventsView([
      ended('2026-11-29', '2026-11-30'),
      ended('2026-12-01', '2026-12-02'),
      ended('2026-12-03', '2026-12-04')
    ]);

    expect(firstDays(view.shown)).toEqual(['2026-12-03']);
    expect(firstDays(view.folded)).toEqual(['2026-11-29', '2026-12-01']);
  });

  it('folds nothing when the only event has ended', () => {
    const view = eventsView([ended('2026-12-03', '2026-12-04')]);

    expect(firstDays(view.shown)).toEqual(['2026-12-03']);
    expect(view.folded).toEqual([]);
  });

  it('explains that some day is met when there are no events', () => {
    const days = buildWeatherRiskDays({
      day: { infection: 'notMet' },
      byDate: { '2026-12-03': { infection: 'met' } }
    });

    const view = eventsView([], days);

    expect(view).toEqual({
      shown: [],
      folded: [],
      noEventsReason: 'someDaysMet'
    });
  });

  it('explains that no day is met when there are no events', () => {
    expect(eventsView([]).noEventsReason).toBe('noDaysMet');
  });

  it('is empty and without a reason when the entry has no criteria', () => {
    const days = buildWeatherRiskDays();

    const view = buildInfectionEventsView({
      events: [],
      days,
      strip: stripOf(days),
      hasCriteria: false
    });

    expect(view).toEqual({ shown: [], folded: [] });
    expect(view).not.toHaveProperty('noEventsReason');
  });
});
