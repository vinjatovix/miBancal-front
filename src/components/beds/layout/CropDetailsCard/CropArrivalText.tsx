import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import { formatCalendarDayWithYear } from '../../../../shared/utils/calendarDay';
import type { CropArrivalSummary } from './cropArrivalSummary';
import type { SharedFlag, SharedText } from './cropDetailsValues';

function dayText({ value, isMixed }: SharedText): string {
  return isMixed
    ? t('cropDetails.arrival.several_days')
    : t('cropDetails.arrival.day', { day: formatCalendarDayWithYear(value) });
}

function estimateText({ value, isMixed }: SharedFlag): string | undefined {
  if (isMixed) return t('cropDetails.arrival.several_estimates');
  return value ? t('cropDetails.arrival.estimated') : undefined;
}

export default function CropArrivalText({
  arrival: { day, estimatedSowing }
}: {
  readonly arrival: CropArrivalSummary;
}): JSX.Element {
  const estimate = estimateText(estimatedSowing);
  return (
    <>
      <p className="crop-details-card__arrival">{dayText(day)}</p>
      {estimate && <p className="crop-details-card__arrival">{estimate}</p>}
    </>
  );
}
