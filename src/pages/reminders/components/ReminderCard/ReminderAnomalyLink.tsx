import { Link } from 'react-router-dom';

import { t } from '../../../../i18n/core/t';
import { anomalyPath } from '../../../../shared/seo/recordPaths';
import type { AnomalySummary } from '../../../../types/Anomaly/Anomaly';

export interface ReminderAnomalyLinkProps {
  readonly slug: string;
  readonly anomaly?: AnomalySummary;
}

export default function ReminderAnomalyLink({
  slug,
  anomaly
}: ReminderAnomalyLinkProps) {
  if (!anomaly) {
    return (
      <span className="reminder-card__anomaly-retired">
        {slug} {t('reminder.system.notInCatalog')}
      </span>
    );
  }

  return (
    <Link to={anomalyPath(slug)} className="reminder-card__link">
      {anomaly.name || slug}
    </Link>
  );
}
