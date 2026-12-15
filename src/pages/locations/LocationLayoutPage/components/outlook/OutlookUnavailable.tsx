import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import Button from '../../../../../shared/components/Button/Button';
import Icon from '../../../../../shared/components/Icon/Icon';
import type { UnavailableReasonView } from './outlookValueViews';

export interface OutlookUnavailableProps {
  readonly reason: UnavailableReasonView;
}

export default function OutlookUnavailable({
  reason
}: OutlookUnavailableProps): JSX.Element {
  return (
    <div className="outlook-unavailable" role="note">
      <Icon name="public" decorative className="outlook-unavailable__icon" />
      <h2 className="outlook-unavailable__title">
        {t(`anomalyOutlook.unavailable.${reason}.title`)}
      </h2>
      <p className="outlook-unavailable__text">
        {t(`anomalyOutlook.unavailable.${reason}.text`)}
      </p>
      <Button variant="primary" to="/locations">
        {t('anomalyOutlook.unavailable.action')}
      </Button>
    </div>
  );
}
