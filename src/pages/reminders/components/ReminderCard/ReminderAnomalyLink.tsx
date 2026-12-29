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
      <>
        {slug} {t('reminder.system.notInCatalog')}
      </>
    );
  }

  return <Link to={anomalyPath(slug)}>{anomaly.name || slug}</Link>;
}
