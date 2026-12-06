import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import { formatCalendarDay } from '../../../../../shared/utils/calendarDay';

export interface OutlookHeaderProps {
  readonly asOf: string;
  readonly southernHemisphere: boolean;
}

export default function OutlookHeader({
  asOf,
  southernHemisphere
}: OutlookHeaderProps): JSX.Element {
  return (
    <header className="outlook-header">
      <h2 className="outlook-header__title">
        {t('anomalyOutlook.header.title')}
      </h2>
      <p className="outlook-header__as-of">
        {t('anomalyOutlook.header.asOf', {
          date: formatCalendarDay(asOf, asOf)
        })}
      </p>
      <p className="outlook-header__notice">
        {t('anomalyOutlook.header.orientative')}
      </p>
      {southernHemisphere && (
        <p className="outlook-header__notice">
          {t('anomalyOutlook.header.southern')}
        </p>
      )}
    </header>
  );
}
