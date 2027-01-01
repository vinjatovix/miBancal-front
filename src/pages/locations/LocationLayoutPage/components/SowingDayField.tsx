import type { JSX } from 'react';

import CropDayField from '../../../../components/beds/layout/CropDayField/CropDayField';
import type { CropFieldLock } from '../../../../components/beds/layout/CropDetailsCard/cropFieldLock';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import type { SowingDay } from '../hooks/useSowingDay';

interface SowingDayFieldProps {
  readonly day: SowingDay;
  readonly lock?: CropFieldLock;
}

export default function SowingDayField({
  day: { sowingDay, today, isMissing, chooseSowingDay },
  lock
}: SowingDayFieldProps): JSX.Element {
  return (
    <CropDayField
      label={t('cropDetails.sowingDay.label')}
      day={sowingDay}
      today={today}
      plannedNotice={(day) => t('cropDetails.sowingDay.planned', { day })}
      error={isMissing ? t('cropDetails.sowingDay.required') : undefined}
      hint={lock?.reason}
      readOnly={lock?.keepsFocus}
      onChange={chooseSowingDay}
    />
  );
}
