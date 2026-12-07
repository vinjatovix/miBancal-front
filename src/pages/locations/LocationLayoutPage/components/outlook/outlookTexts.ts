import { t } from '../../../../../i18n/core/t';
import type { I18nKey } from '../../../../../i18n/core/types';
import {
  calendarDaysBetween,
  formatCalendarDay
} from '../../../../../shared/utils/calendarDay';
import type {
  EmergenceFlightView,
  ThresholdSituationView
} from './emergenceFlightView';
import type { PointView, RemedyPurposeView } from './outlookValueViews';

const PURPOSE_LIST_FORMAT = new Intl.ListFormat('es', {
  style: 'long',
  type: 'conjunction'
});

const GENERATION_KEYS: ReadonlyMap<number, I18nKey> = new Map([
  [1, 'anomalyOutlook.flights.generations.first'],
  [2, 'anomalyOutlook.flights.generations.second'],
  [3, 'anomalyOutlook.flights.generations.third'],
  [4, 'anomalyOutlook.flights.generations.fourth'],
  [5, 'anomalyOutlook.flights.generations.fifth']
]);

function describePastDistance(daysAgo: number): string {
  return daysAgo === 1
    ? t('anomalyOutlook.threshold.distance.daysAgo_one')
    : t('anomalyOutlook.threshold.distance.daysAgo_other', { count: daysAgo });
}

export function describeDistance(days: number): string {
  if (Number.isNaN(days)) return t('anomalyOutlook.threshold.distance.unknown');
  if (days === 0) return t('anomalyOutlook.threshold.distance.today');
  if (days === 1) return t('anomalyOutlook.threshold.distance.tomorrow');
  if (days > 1) {
    return t('anomalyOutlook.threshold.distance.inDays', {
      count: days
    });
  }
  return describePastDistance(-days);
}

function datedPhraseParams(date: string, asOf: string): Record<string, string> {
  return {
    date: formatCalendarDay(date, asOf),
    distance: describeDistance(calendarDaysBetween(asOf, date))
  };
}

export function describeThresholdSituation(
  situation: ThresholdSituationView,
  asOf: string
): string {
  switch (situation.kind) {
    case 'reached':
      return t(
        'anomalyOutlook.threshold.situations.reached',
        datedPhraseParams(situation.date, asOf)
      );
    case 'forecast':
      return t(
        'anomalyOutlook.threshold.situations.forecast',
        datedPhraseParams(situation.date, asOf)
      );
    case 'range':
      return t('anomalyOutlook.threshold.situations.range', {
        from: formatCalendarDay(situation.earliest, asOf),
        to: formatCalendarDay(situation.latest, asOf)
      });
    case 'rangeOpen':
      return t('anomalyOutlook.threshold.situations.rangeOpen', {
        from: formatCalendarDay(situation.earliest, asOf),
        after: formatCalendarDay(situation.after, asOf)
      });
    case 'noDate':
      return t('anomalyOutlook.threshold.situations.noDate', {
        reason: t(`anomalyOutlook.threshold.noDateReasons.${situation.reason}`)
      });
    default:
      return t('anomalyOutlook.threshold.situations.unknown');
  }
}

export function describeMissingWeather(days: number): string {
  return days === 1
    ? t('anomalyOutlook.card.missingWeather_one')
    : t('anomalyOutlook.card.missingWeather_other', { count: days });
}

export function describeRemedyPurposes(
  purposes: readonly RemedyPurposeView[]
): string {
  return PURPOSE_LIST_FORMAT.format(
    purposes.map((purpose) => t(`anomalyOutlook.remedies.purposes.${purpose}`))
  );
}

export function describeGeneration(generation: number): string {
  const key = GENERATION_KEYS.get(generation);
  return key
    ? t(key)
    : t('anomalyOutlook.flights.generations.other', { generation });
}

function reachedOn(
  flight: EmergenceFlightView,
  point: PointView
): string | undefined {
  const situation = flight.thresholds.find(
    (threshold) => threshold.point === point
  )?.situation;
  return situation?.kind === 'reached' ? situation.date : undefined;
}

export function describeFlightClosure(
  flight: EmergenceFlightView,
  asOf: string
): string | undefined {
  const endedOn = reachedOn(flight, 'end');
  if (endedOn) {
    return t('anomalyOutlook.flights.ended', {
      date: formatCalendarDay(endedOn, asOf)
    });
  }
  const startedOn = reachedOn(flight, 'start');
  return startedOn
    ? t('anomalyOutlook.flights.started', {
        date: formatCalendarDay(startedOn, asOf)
      })
    : undefined;
}
