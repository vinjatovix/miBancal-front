import { useId, type JSX } from 'react';
import { Link } from 'react-router-dom';

import { t } from '../../../../../i18n/core/t';
import ScientificName from '../../../../../shared/components/ScientificName/ScientificName';
import InfectionEventList from './InfectionEventList';
import OutlookAttentionBadge from './OutlookAttentionBadge';
import OutlookRemedyList from './OutlookRemedyList';
import WeatherRiskStrip from './WeatherRiskStrip';
import {
  describeSeasonMark,
  describeWeatherRiskMissingWeather
} from './weatherRiskTexts';
import type { WeatherRiskEntryView } from './weatherRiskView';

interface WeatherRiskCardProps {
  readonly entry: WeatherRiskEntryView;
  readonly asOf: string;
}

interface WeatherRiskEntryProps {
  readonly entry: WeatherRiskEntryView;
}

function WeatherRiskIdentity({
  entry
}: WeatherRiskEntryProps): JSX.Element | null {
  const category =
    entry.category === 'unknown'
      ? undefined
      : t(`anomalyOutlook.weatherRisks.card.categories.${entry.category}`);
  if (category === undefined && !entry.scientificName) return null;
  return (
    <p className="weather-risk-card__identity">
      {category !== undefined && (
        <span className="weather-risk-card__category">{category}</span>
      )}
      {entry.scientificName && (
        <ScientificName>{entry.scientificName}</ScientificName>
      )}
    </p>
  );
}

function WeatherRiskMarks({ entry }: WeatherRiskEntryProps): JSX.Element {
  return (
    <div className="outlook-card__marks">
      <OutlookAttentionBadge attention={entry.attention} />
      {entry.approximate && (
        <span className="outlook-mark">
          {t('anomalyOutlook.card.approximate')}
        </span>
      )}
      {!entry.hasCriteria && (
        <span className="outlook-mark">
          {t('anomalyOutlook.weatherRisks.card.seasonOnly')}
        </span>
      )}
    </div>
  );
}

function WeatherRiskNotices({ entry }: WeatherRiskEntryProps): JSX.Element {
  return (
    <>
      {entry.daysWithoutWeather > 0 && (
        <p className="outlook-card__notice">
          {describeWeatherRiskMissingWeather(
            entry.daysWithoutWeather,
            entry.hasCriteria
          )}
        </p>
      )}
      {entry.forecastWithoutWeather && (
        <p className="outlook-card__notice">
          {t('anomalyOutlook.weatherRisks.card.forecastWithoutWeather')}
        </p>
      )}
      {entry.strip === null && (
        <p className="outlook-card__notice">
          {t('anomalyOutlook.weatherRisks.card.noStrip')}
        </p>
      )}
    </>
  );
}

export default function WeatherRiskCard({
  entry,
  asOf
}: WeatherRiskCardProps): JSX.Element {
  const titleId = useId();
  const seasonMark = describeSeasonMark(entry.seasonMark);

  return (
    <li className="outlook-card">
      <article className="outlook-card__article" aria-labelledby={titleId}>
        <header className="outlook-card__header">
          <h4 id={titleId} className="outlook-card__title">
            <Link
              to={`/anomalies/${entry.slug}`}
              className="outlook-card__link"
            >
              {entry.name}
            </Link>
          </h4>
          <WeatherRiskIdentity entry={entry} />
          <WeatherRiskMarks entry={entry} />
        </header>
        <div className="outlook-card__body">
          {seasonMark && (
            <p className="weather-risk-card__season">{seasonMark}</p>
          )}
          <WeatherRiskNotices entry={entry} />
          {entry.strip && <WeatherRiskStrip strip={entry.strip} asOf={asOf} />}
          {entry.hasCriteria && (
            <InfectionEventList events={entry.events} asOf={asOf} />
          )}
        </div>
        <OutlookRemedyList remedies={entry.remedies} />
      </article>
    </li>
  );
}
