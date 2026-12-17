import type {
  InfectionEvent,
  WeatherRiskDay
} from '../../../../../types/Location/AnomalyOutlook';
import {
  toInfectionTimingView,
  type InfectionTimingView
} from './outlookValueViews';
import type { WeatherRiskStripView } from './weatherRiskStripView';

export interface InfectionEventView {
  readonly firstDay: string;
  readonly requirementMetOn: string;
  readonly lastDay: string;
  readonly timing: InfectionTimingView;
  readonly requirementMetOnFirstDay: boolean;
  readonly mayHaveStartedEarlier: boolean;
  readonly mayContinue: boolean;
}

export type NoInfectionEventsReason = 'someDaysMet' | 'noDaysMet';

export interface InfectionEventsView {
  readonly shown: readonly InfectionEventView[];
  readonly folded: readonly InfectionEventView[];
  readonly noEventsReason?: NoInfectionEventsReason;
}

export interface InfectionEventsSource {
  readonly events: readonly InfectionEvent[];
  readonly days: readonly WeatherRiskDay[];
  readonly strip: WeatherRiskStripView | null;
  readonly hasCriteria: boolean;
}

function fallsOnStripEdge(day: string, edge: string | undefined): boolean {
  return edge !== undefined && day === edge;
}

function toEventView(
  event: InfectionEvent,
  strip: WeatherRiskStripView | null
): InfectionEventView {
  return {
    firstDay: event.firstDay,
    requirementMetOn: event.requirementMetOn,
    lastDay: event.lastDay,
    timing: toInfectionTimingView(event.timing),
    requirementMetOnFirstDay: event.firstDay === event.requirementMetOn,
    mayHaveStartedEarlier: fallsOnStripEdge(event.firstDay, strip?.firstDate),
    mayContinue: fallsOnStripEdge(event.lastDay, strip?.lastDate)
  };
}

function withoutEvents(days: readonly WeatherRiskDay[]): InfectionEventsView {
  return {
    shown: [],
    folded: [],
    noEventsReason: days.some((day) => day.infection === 'met')
      ? 'someDaysMet'
      : 'noDaysMet'
  };
}

function foldEnded(events: readonly InfectionEventView[]): InfectionEventsView {
  const shown = events.filter((event) => event.timing !== 'ended');
  const ended = events.filter((event) => event.timing === 'ended');
  if (shown.length > 0) return { shown, folded: ended };
  return { shown: ended.slice(-1), folded: ended.slice(0, -1) };
}

export function buildInfectionEventsView({
  events,
  days,
  strip,
  hasCriteria
}: InfectionEventsSource): InfectionEventsView {
  if (!hasCriteria) return { shown: [], folded: [] };
  if (events.length === 0) return withoutEvents(days);
  return foldEnded(events.map((event) => toEventView(event, strip)));
}
