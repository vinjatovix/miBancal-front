import { Link } from 'react-router-dom';

import { t } from '../../../../i18n/core/t';
import { tValue } from '../../../../i18n/core/tValue';
import BodySection from '../../../../shared/components/BodySection/BodySection';
import { gardenInputPath } from '../../../../shared/seo/recordPaths';
import {
  isRemedySummary,
  type AnomalyRemedyView
} from '../../../../types/Anomaly/Anomaly';
import { AnomalyRemedySources } from './AnomalyRemedySources';

import './anomalyRemedies.css';

export interface AnomalyRemediesProps {
  readonly remedies?: readonly AnomalyRemedyView[];
}

export function AnomalyRemedies({ remedies }: AnomalyRemediesProps) {
  if (!remedies || remedies.length === 0) {
    return null;
  }

  return (
    <BodySection title={t('anomaly.remedies.title')} icon="local_pharmacy">
      <ul className="anomaly-remedies__list">
        {remedies.map((remedy, index) => {
          const isSummary = isRemedySummary(remedy.input);
          const key = isSummary ? remedy.input.id : `${remedy.input}-${index}`;

          return (
            <li key={key} className="anomaly-remedy">
              <div className="anomaly-remedy__header">
                {isSummary ? (
                  <Link
                    to={gardenInputPath(remedy.input.slug)}
                    className="anomaly-remedy__link"
                  >
                    {remedy.input.name}
                  </Link>
                ) : (
                  <span className="anomaly-remedy__retired-name">
                    {remedy.input}
                  </span>
                )}
                {remedy.purposes && remedy.purposes.length > 0 && (
                  <div className="anomaly-remedy__badges">
                    {remedy.purposes.map((purpose) => (
                      <span
                        key={purpose}
                        className={`anomaly-remedy__badge anomaly-remedy__badge--${purpose}`}
                      >
                        {tValue('anomaly.remedyPurposeValues', purpose)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              {remedy.resources && remedy.resources.length > 0 && (
                <AnomalyRemedySources resources={remedy.resources} />
              )}
            </li>
          );
        })}
      </ul>
    </BodySection>
  );
}
