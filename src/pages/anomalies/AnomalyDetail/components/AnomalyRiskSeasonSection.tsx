import { useState } from 'react';

import { t } from '../../../../i18n/core/t';
import Badge from '../../../../shared/components/Badge/Badge';
import BodySection from '../../../../shared/components/BodySection/BodySection';
import { HemisphereToggle } from '../../../../shared/components/HemisphereToggle/HemisphereToggle';
import { MonthChips } from '../../../../shared/components/MonthChips/MonthChips';
import { SourcesDisclosure } from '../../../../shared/components/SourcesDisclosure/SourcesDisclosure';
import { formatDecimal } from '../../../../shared/utils/formatDecimal';
import { formatMeanTemperature } from '../../../../shared/utils/formatMeanTemperature';
import type {
  Anomaly,
  InfectionCriteria
} from '../../../../types/Anomaly/Anomaly';
import './anomalyRiskSeasonSection.css';

interface AnomalyRiskSeasonSectionProps {
  readonly anomaly: Anomaly;
}

function InfectionConditionsList({
  criteria
}: {
  readonly criteria: InfectionCriteria;
}) {
  const {
    consecutiveDays,
    minimumTemperature,
    meanTemperature,
    humidHours,
    minimumPrecipitation
  } = criteria;

  const formattedMean = meanTemperature
    ? formatMeanTemperature(meanTemperature)
    : '';

  return (
    <ul className="anomaly-risk-season-section__infection-conditions">
      <li className="anomaly-risk-season-section__condition-chip">
        {consecutiveDays === 1
          ? t('anomaly.risk_season.consecutive_days_single')
          : t('anomaly.risk_season.consecutive_days_plural', {
              days: consecutiveDays
            })}
      </li>
      {minimumTemperature !== undefined && (
        <li className="anomaly-risk-season-section__condition-chip">
          {t('anomaly.risk_season.min_temp', {
            temp: formatDecimal(minimumTemperature)
          })}
        </li>
      )}
      {formattedMean !== '' && (
        <li className="anomaly-risk-season-section__condition-chip">
          {formattedMean}
        </li>
      )}
      {humidHours !== undefined && (
        <li className="anomaly-risk-season-section__condition-chip">
          {t('anomaly.risk_season.humid_hours', { hours: humidHours })}
        </li>
      )}
      {minimumPrecipitation !== undefined && (
        <li className="anomaly-risk-season-section__condition-chip">
          {t('anomaly.risk_season.min_precipitation', {
            mm: formatDecimal(minimumPrecipitation)
          })}
        </li>
      )}
    </ul>
  );
}

export function AnomalyRiskSeasonSection({
  anomaly
}: AnomalyRiskSeasonSectionProps) {
  const [hemisphere, setHemisphere] = useState<'north' | 'south'>('north');

  if (!anomaly.riskSeason || anomaly.category === 'disorder') {
    return null;
  }

  const { riskSeason, infectionCriteria } = anomaly;
  const isDisease = anomaly.category === 'disease';
  const hasInfectionCriteria = isDisease && Boolean(infectionCriteria);

  return (
    <BodySection title={t('anomaly.risk_season.title')} icon="calendar_today">
      <div className="anomaly-risk-season-section">
        <div className="anomaly-risk-season-section__header">
          <HemisphereToggle value={hemisphere} onChange={setHemisphere} />
          {riskSeason.approximate && (
            <Badge>{t('anomaly.risk_season.approximate')}</Badge>
          )}
        </div>

        <MonthChips months={riskSeason.months} hemisphere={hemisphere} />

        <p className="anomaly-risk-season-section__temperature">
          {formatMeanTemperature(riskSeason.meanTemperature)}
        </p>

        {riskSeason.sources && riskSeason.sources.length > 0 && (
          <SourcesDisclosure
            summary={t('anomaly.risk_season.sources', {
              count: riskSeason.sources.length
            })}
          >
            {riskSeason.sources.map((source, index) => (
              <li key={`${source}-${index}`}>{source}</li>
            ))}
          </SourcesDisclosure>
        )}

        {hasInfectionCriteria && infectionCriteria && (
          <div className="anomaly-risk-season-section__infection">
            <div className="anomaly-risk-season-section__infection-header">
              <h3 className="anomaly-risk-season-section__infection-title">
                {t('anomaly.risk_season.infection_title')}
              </h3>
              {infectionCriteria.approximate && (
                <Badge>{t('anomaly.risk_season.approximate')}</Badge>
              )}
            </div>

            <InfectionConditionsList criteria={infectionCriteria} />

            {infectionCriteria.sources &&
              infectionCriteria.sources.length > 0 && (
                <SourcesDisclosure
                  summary={t('anomaly.risk_season.sources', {
                    count: infectionCriteria.sources.length
                  })}
                >
                  {infectionCriteria.sources.map((source, index) => (
                    <li key={`${source}-${index}`}>{source}</li>
                  ))}
                </SourcesDisclosure>
              )}
          </div>
        )}
      </div>
    </BodySection>
  );
}

export default AnomalyRiskSeasonSection;
