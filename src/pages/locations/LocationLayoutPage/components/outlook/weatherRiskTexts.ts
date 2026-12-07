import { t } from '../../../../../i18n/core/t';
import {
  calendarDaysBetween,
  formatCalendarDay
} from '../../../../../shared/utils/calendarDay';
import type { InfectionEventView } from './infectionEventView';
import { describeDistance } from './outlookTexts';
import type {
  WeatherRiskDayView,
  WeatherRiskStripView
} from './weatherRiskStripView';
import type { WeatherRiskSeasonMark } from './weatherRiskView';

const STRIP_PART_SEPARATOR = ', ';

export function describeSeasonMark(
  mark: WeatherRiskSeasonMark
): string | undefined {
  return mark === 'noDays'
    ? undefined
    : t(`anomalyOutlook.weatherRisks.season.${mark}`);
}

export function describeInfectionTiming(
  event: InfectionEventView,
  asOf: string
): string {
  return event.timing === 'ended'
    ? t('anomalyOutlook.weatherRisks.events.timing.ended', {
        date: formatCalendarDay(event.lastDay, asOf)
      })
    : t(`anomalyOutlook.weatherRisks.events.timing.${event.timing}`);
}

function describeEventStart(event: InfectionEventView, asOf: string): string {
  return t(
    event.mayHaveStartedEarlier
      ? 'anomalyOutlook.weatherRisks.events.phrase.fromEarlier'
      : 'anomalyOutlook.weatherRisks.events.phrase.from',
    { date: formatCalendarDay(event.firstDay, asOf) }
  );
}

function describeEventEnd(event: InfectionEventView, asOf: string): string {
  return t(
    event.mayContinue
      ? 'anomalyOutlook.weatherRisks.events.phrase.untilLater'
      : 'anomalyOutlook.weatherRisks.events.phrase.until',
    { date: formatCalendarDay(event.lastDay, asOf) }
  );
}

export function describeInfectionEvent(
  event: InfectionEventView,
  asOf: string
): string {
  const from = describeEventStart(event, asOf);
  const until = describeEventEnd(event, asOf);
  const distance = describeDistance(
    calendarDaysBetween(asOf, event.requirementMetOn)
  );
  if (event.requirementMetOnFirstDay) {
    return t('anomalyOutlook.weatherRisks.events.phrase.sameDay', {
      from,
      distance,
      until
    });
  }
  return t('anomalyOutlook.weatherRisks.events.phrase.general', {
    from,
    requirementMetOn: formatCalendarDay(event.requirementMetOn, asOf),
    distance,
    until
  });
}

export function describeStripLabel(
  strip: WeatherRiskStripView,
  asOf: string
): string {
  return t('anomalyOutlook.weatherRisks.strip.label', {
    first: formatCalendarDay(strip.firstDate, asOf),
    last: formatCalendarDay(strip.lastDate, asOf)
  });
}

function describeStripDayBase(day: WeatherRiskDayView, asOf: string): string {
  return t('anomalyOutlook.weatherRisks.strip.day', {
    date: formatCalendarDay(day.date, asOf),
    timeframe: t(
      `anomalyOutlook.weatherRisks.strip.timeframes.${day.timeframe}`
    ),
    season: t(
      day.inSeason
        ? 'anomalyOutlook.weatherRisks.strip.season.in'
        : 'anomalyOutlook.weatherRisks.strip.season.out'
    )
  });
}

function describeStripDayParts(
  day: WeatherRiskDayView,
  asOf: string
): string[] {
  const parts = [describeStripDayBase(day, asOf)];
  if (day.infection !== undefined) {
    parts.push(
      t(`anomalyOutlook.weatherRisks.strip.infection.${day.infection}`)
    );
  }
  if (day.eventPosition !== undefined) {
    parts.push(t('anomalyOutlook.weatherRisks.strip.inEvent'));
  }
  return parts;
}

export function describeStripDay(
  day: WeatherRiskDayView,
  asOf: string
): string {
  return t('anomalyOutlook.weatherRisks.strip.sentence', {
    text: describeStripDayParts(day, asOf).join(STRIP_PART_SEPARATOR)
  });
}

export function describeWeatherRiskMissingWeather(
  count: number,
  hasCriteria: boolean
): string {
  if (hasCriteria) {
    return count === 1
      ? t('anomalyOutlook.weatherRisks.card.missingWeatherWithCriteria_one')
      : t('anomalyOutlook.weatherRisks.card.missingWeatherWithCriteria_other', {
          count
        });
  }
  return count === 1
    ? t('anomalyOutlook.weatherRisks.card.missingWeatherSeasonOnly_one')
    : t('anomalyOutlook.weatherRisks.card.missingWeatherSeasonOnly_other', {
        count
      });
}
