import { useId, type JSX } from 'react';
import { Link } from 'react-router-dom';

import { t } from '../../../../../i18n/core/t';
import ScientificName from '../../../../../shared/components/ScientificName/ScientificName';
import { anomalyPath } from '../../../../../shared/seo/recordPaths';
import { formatCalendarDay } from '../../../../../shared/utils/calendarDay';
import { formatDecimal } from '../../../../../shared/utils/formatDecimal';
import type { EmergenceWindowView } from './emergenceOutlookView';
import EmergenceFlightList from './EmergenceFlightList';
import OutlookAttentionBadge from './OutlookAttentionBadge';
import OutlookCardAffectedCrops from './OutlookCardAffectedCrops';
import OutlookRemedyList from './OutlookRemedyList';
import { describeMissingWeather } from './outlookTexts';
import {
  NO_CROP_CONTEXT,
  type OutlookCropContext
} from './threatenedCropsView';
import ThresholdDegreeDaysDetail from './ThresholdDegreeDaysDetail';

export interface EmergenceWindowCardProps {
  readonly window: EmergenceWindowView;
  readonly asOf: string;
  readonly cropContext?: OutlookCropContext;
}

type HeatSummaryProps = Pick<EmergenceWindowCardProps, 'window' | 'asOf'>;

function HeatSummary({ window, asOf }: HeatSummaryProps): JSX.Element {
  const countFrom = formatCalendarDay(window.countFrom, asOf);
  if (!window.started) {
    return (
      <p className="outlook-card__notice">
        {t('anomalyOutlook.card.notStarted', { countFrom })}
      </p>
    );
  }
  return (
    <div className="outlook-card__heat">
      <p className="outlook-card__degree-days">
        {t('anomalyOutlook.card.degreeDays', {
          value: formatDecimal(window.accumulatedDegreeDays),
          countFrom
        })}
      </p>
      <p className="outlook-card__help">
        {t('anomalyOutlook.card.degreeDaysHelp')}
      </p>
    </div>
  );
}

export default function EmergenceWindowCard({
  window,
  asOf,
  cropContext = NO_CROP_CONTEXT
}: EmergenceWindowCardProps): JSX.Element {
  const titleId = useId();

  return (
    <li className="outlook-card">
      <article className="outlook-card__article" aria-labelledby={titleId}>
        <header className="outlook-card__header">
          <h4 id={titleId} className="outlook-card__title">
            <Link to={anomalyPath(window.slug)} className="outlook-card__link">
              {window.name}
            </Link>
          </h4>
          {window.scientificName && (
            <ScientificName>{window.scientificName}</ScientificName>
          )}
          <div className="outlook-card__marks">
            <OutlookAttentionBadge attention={window.attention} />
            {window.approximate && (
              <span className="outlook-mark">
                {t('anomalyOutlook.card.approximate')}
              </span>
            )}
          </div>
        </header>
        <div className="outlook-card__body">
          <HeatSummary window={window} asOf={asOf} />
          {window.daysWithoutWeather > 0 && (
            <p className="outlook-card__notice">
              {describeMissingWeather(window.daysWithoutWeather)}
            </p>
          )}
          <EmergenceFlightList window={window} asOf={asOf} />
          <ThresholdDegreeDaysDetail flights={window.flights} />
          <OutlookCardAffectedCrops
            affectedCrops={window.affectedCrops}
            context={cropContext}
          />
        </div>
        <OutlookRemedyList remedies={window.remedies} />
      </article>
    </li>
  );
}
