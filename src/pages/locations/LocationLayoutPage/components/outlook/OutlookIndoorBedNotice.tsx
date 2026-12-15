import type { JSX } from 'react';
import { t } from '../../../../../i18n/core/t';
import Icon from '../../../../../shared/components/Icon/Icon';

import './outlookIndoorBedNotice.css';

export interface OutlookIndoorBedNoticeProps {
  readonly isFilterActive: boolean;
}

export default function OutlookIndoorBedNotice({
  isFilterActive
}: OutlookIndoorBedNoticeProps): JSX.Element {
  return (
    <article className="outlook-indoor-bed-notice">
      <div className="outlook-indoor-bed-notice__icon">
        <Icon name="info" decorative />
      </div>
      <div className="outlook-indoor-bed-notice__content">
        <h3 className="outlook-indoor-bed-notice__title">
          {isFilterActive
            ? t('anomalyOutlook.indoorNotice.titleSingle')
            : t('anomalyOutlook.indoorNotice.title')}
        </h3>
        <p className="outlook-indoor-bed-notice__description">
          {isFilterActive
            ? t('anomalyOutlook.indoorNotice.descriptionSingle')
            : t('anomalyOutlook.indoorNotice.description')}
        </p>
      </div>
    </article>
  );
}
