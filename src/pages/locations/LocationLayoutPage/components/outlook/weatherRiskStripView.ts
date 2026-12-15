import {
  calendarDayOfMonth,
  calendarDaysBetween,
  calendarIsoWeekday
} from '../../../../../shared/utils/calendarDay';
import type {
  InfectionEvent,
  WeatherRiskDay
} from '../../../../../types/Location/AnomalyOutlook';
import { toInfectionDayView, type InfectionDayView } from './outlookValueViews';

export type WeatherRiskTimeframe = 'past' | 'today' | 'forecast';
export type InfectionEventPosition = 'single' | 'start' | 'middle' | 'end';

export interface WeatherRiskDayView {
  readonly date: string;
  readonly dayOfMonth: number;
  readonly timeframe: WeatherRiskTimeframe;
  readonly inSeason: boolean;
  readonly infection?: InfectionDayView;
  readonly eventPosition?: InfectionEventPosition;
}

export interface WeatherRiskStripView {
  readonly days: readonly WeatherRiskDayView[];
  readonly firstDate: string;
  readonly firstWeekday: number;
  readonly lastDate: string;
}

const NO_EVENT = -1;

export function timeframeOf(date: string, asOf: string): WeatherRiskTimeframe {
  const offset = calendarDaysBetween(asOf, date);
  if (offset < 0) return 'past';
  return offset === 0 ? 'today' : 'forecast';
}

function eventIndexOf(date: string, events: readonly InfectionEvent[]): number {
  return events.findIndex(
    (event) => event.firstDay <= date && date <= event.lastDay
  );
}

function positionOf(
  eventIndices: readonly number[],
  index: number
): InfectionEventPosition | undefined {
  const current = eventIndices[index];
  if (current === NO_EVENT) return undefined;
  const joinsPrevious = index > 0 && eventIndices[index - 1] === current;
  const joinsNext = eventIndices[index + 1] === current;
  if (joinsPrevious && joinsNext) return 'middle';
  if (joinsPrevious) return 'end';
  return joinsNext ? 'start' : 'single';
}

function toDayView(
  day: WeatherRiskDay,
  asOf: string,
  eventPosition: InfectionEventPosition | undefined
): WeatherRiskDayView {
  return {
    date: day.date,
    dayOfMonth: calendarDayOfMonth(day.date),
    timeframe: timeframeOf(day.date, asOf),
    inSeason: day.inSeason,
    ...(day.infection !== undefined && {
      infection: toInfectionDayView(day.infection)
    }),
    ...(eventPosition !== undefined && { eventPosition })
  };
}

export function buildWeatherRiskStrip(
  days: readonly WeatherRiskDay[],
  events: readonly InfectionEvent[],
  asOf: string
): WeatherRiskStripView | null {
  if (!days.some((day) => day.date === asOf)) return null;
  const eventIndices = days.map((day) => eventIndexOf(day.date, events));
  return {
    days: days.map((day, index) =>
      toDayView(day, asOf, positionOf(eventIndices, index))
    ),
    firstDate: days[0].date,
    firstWeekday: calendarIsoWeekday(days[0].date),
    lastDate: days.at(-1)?.date ?? days[0].date
  };
}
