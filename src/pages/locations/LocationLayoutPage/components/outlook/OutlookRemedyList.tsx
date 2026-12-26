import type { JSX } from 'react';
import { Link } from 'react-router-dom';

import { t } from '../../../../../i18n/core/t';
import { gardenInputPath } from '../../../../../shared/seo/recordPaths';
import { keyedByContent } from '../../../../../shared/utils/keyedByContent';
import type { OutlookRemedyView } from './outlookRemedyView';
import { describeRemedyPurposes } from './outlookTexts';

export interface OutlookRemedyListProps {
  readonly remedies: readonly OutlookRemedyView[];
}

export default function OutlookRemedyList({
  remedies
}: OutlookRemedyListProps): JSX.Element {
  return (
    <div className="outlook-remedies">
      <h5 className="outlook-remedies__title">
        {t('anomalyOutlook.remedies.title')}
      </h5>
      {remedies.length === 0 ? (
        <p className="outlook-remedies__empty">
          {t('anomalyOutlook.remedies.empty')}
        </p>
      ) : (
        <ul className="outlook-remedies__list">
          {keyedByContent(remedies, (remedy) => remedy.slug).map(
            ({ key, item: remedy }) => (
              <li key={key} className="outlook-remedies__item">
                <Link
                  to={gardenInputPath(remedy.slug)}
                  className="outlook-remedies__link"
                >
                  {remedy.name}
                </Link>
                {remedy.purposes.length > 0 && (
                  <span className="outlook-remedies__purposes">
                    {describeRemedyPurposes(remedy.purposes)}
                  </span>
                )}
              </li>
            )
          )}
        </ul>
      )}
    </div>
  );
}
