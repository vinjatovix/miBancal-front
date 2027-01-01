import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import '../../../../i18n/messages/cropDetails';
import { isCalendarDate } from '../../../../shared/utils/calendarDay';
import {
  CROP_ORIGINS,
  type CropOrigin
} from '../../../../shared/utils/cropOrigin';
import { formatCivilDate } from '../../../../shared/utils/formatCivilDate';
import type { SowingDay } from './useSowingDay';

const SHORT_ORIGINS: Record<CropOrigin, I18nKey> = {
  [CROP_ORIGINS.seed]: 'cropDetails.summary.seed',
  [CROP_ORIGINS.boughtSeedling]: 'cropDetails.summary.boughtSeedling',
  [CROP_ORIGINS.other]: 'cropDetails.summary.other'
};

type SummaryDay = Pick<SowingDay, 'sowingDay' | 'today'>;

function shortDay({ sowingDay, today }: SummaryDay): string {
  if (!isCalendarDate(sowingDay)) return t('cropDetails.summary.no_day');
  return sowingDay === today
    ? t('cropDetails.summary.today')
    : formatCivilDate(sowingDay);
}

export function newCropSummary(
  day: SummaryDay,
  origin: CropOrigin | null
): string {
  return t('cropDetails.summary.text', {
    day: shortDay(day),
    origin: t(origin ? SHORT_ORIGINS[origin] : 'cropDetails.summary.by_bed')
  });
}
