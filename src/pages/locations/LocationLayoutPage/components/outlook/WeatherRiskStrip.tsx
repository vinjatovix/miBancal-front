import type { CSSProperties, JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { I18nKey } from '../../../../../i18n/core/types';
import { formatCalendarDay } from '../../../../../shared/utils/calendarDay';
import type { InfectionDayView } from './outlookValueViews';
import type {
  WeatherRiskDayView,
  WeatherRiskStripView
} from './weatherRiskStripView';
import { describeStripDay, describeStripLabel } from './weatherRiskTexts';

const INFECTION_MODIFIERS: Partial<Record<InfectionDayView, string>> = {
  met: 'weather-risk-day--met',
  withoutWeather: 'weather-risk-day--without-weather',
  unknown: 'weather-risk-day--unknown'
};

const WEEKDAY_LABELS: readonly I18nKey[] = [
  'anomalyOutlook.weatherRisks.strip.weekdays.monday',
  'anomalyOutlook.weatherRisks.strip.weekdays.tuesday',
  'anomalyOutlook.weatherRisks.strip.weekdays.wednesday',
  'anomalyOutlook.weatherRisks.strip.weekdays.thursday',
  'anomalyOutlook.weatherRisks.strip.weekdays.friday',
  'anomalyOutlook.weatherRisks.strip.weekdays.saturday',
  'anomalyOutlook.weatherRisks.strip.weekdays.sunday'
];

interface WeatherRiskStripProps {
  readonly strip: WeatherRiskStripView;
  readonly asOf: string;
}

interface WeatherRiskStripStyle extends CSSProperties {
  readonly '--weather-risk-first-weekday': number;
}

function dayClassName(day: WeatherRiskDayView): string {
  return [
    'weather-risk-day',
    day.inSeason
      ? 'weather-risk-day--in-season'
      : 'weather-risk-day--out-of-season',
    day.infection && INFECTION_MODIFIERS[day.infection],
    day.eventPosition && `weather-risk-day--event-${day.eventPosition}`,
    `weather-risk-day--${day.timeframe}`
  ]
    .filter(Boolean)
    .join(' ');
}

function WeatherRiskStripDay({
  day,
  asOf
}: {
  readonly day: WeatherRiskDayView;
  readonly asOf: string;
}): JSX.Element {
  return (
    <li className={dayClassName(day)}>
      <span className="weather-risk-day__cell" aria-hidden="true">
        <span className="weather-risk-day__number">{day.dayOfMonth}</span>
        <span className="weather-risk-day__mark" />
      </span>
      {day.eventPosition && (
        <span className="weather-risk-day__event" aria-hidden="true" />
      )}
      {day.timeframe === 'today' && (
        <span className="weather-risk-day__today" aria-hidden="true">
          {t('anomalyOutlook.weatherRisks.strip.todayMark')}
        </span>
      )}
      <span className="sr-only">{describeStripDay(day, asOf)}</span>
    </li>
  );
}

export default function WeatherRiskStrip({
  strip,
  asOf
}: WeatherRiskStripProps): JSX.Element {
  const firstWeekdayStyle: WeatherRiskStripStyle = {
    '--weather-risk-first-weekday': strip.firstWeekday
  };

  return (
    <div className="weather-risk-strip">
      <div className="weather-risk-strip__weekdays" aria-hidden="true">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label}>{t(label)}</span>
        ))}
      </div>
      <ol
        className="weather-risk-strip__days"
        aria-label={describeStripLabel(strip, asOf)}
        style={firstWeekdayStyle}
      >
        {strip.days.map((day) => (
          <WeatherRiskStripDay key={day.date} day={day} asOf={asOf} />
        ))}
      </ol>
      <div className="weather-risk-strip__labels" aria-hidden="true">
        <span>{formatCalendarDay(strip.firstDate, asOf)}</span>
        <span>{formatCalendarDay(strip.lastDate, asOf)}</span>
      </div>
    </div>
  );
}
