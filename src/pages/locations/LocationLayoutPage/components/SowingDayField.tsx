import type { JSX } from 'react';

import CropDayField from '../../../../components/beds/layout/CropDayField/CropDayField';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import type { SowingDay } from '../hooks/useSowingDay';

interface SowingDayFieldProps {
  readonly day: SowingDay;
}

export default function SowingDayField({
  day: { sowingDay, today, isMissing, chooseSowingDay }
}: SowingDayFieldProps): JSX.Element {
  return (
    <CropDayField
      label={t('cropDetails.sowingDay.label')}
      day={sowingDay}
      today={today}
      plannedNotice={(day) => t('cropDetails.sowingDay.planned', { day })}
      error={isMissing ? t('cropDetails.sowingDay.required') : undefined}
      onChange={chooseSowingDay}
    />
  );
}
