import '../../../../../i18n/messages/cropDetails';
import { t } from '../../../../../i18n/core/t';
import type { I18nKey } from '../../../../../i18n/core/types';
import {
  SOWING_LIMITS,
  type SowingLimit,
  type SowingLimitBreach
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsLimits';
import { formatCalendarDay } from '../../../../../shared/utils/calendarDay';
import type { CropPlacementItem } from '../../../../../types/PlantInstance/plantPlacementTypes';
import type { DetailedCrop } from './cropDetailsOf';

const LIMIT_KEYS: Record<SowingLimit, I18nKey> = {
  [SOWING_LIMITS.transplant]: 'cropDetails.limit.sown_transplant',
  [SOWING_LIMITS.planted]: 'cropDetails.limit.sown_planted',
  [SOWING_LIMITS.germinated]: 'cropDetails.limit.sown_germinated'
};

function cropLabel(
  crop: CropPlacementItem,
  selected: readonly DetailedCrop[]
): string {
  const { commonName: name } = crop;
  const isRepeated =
    selected.filter((other) => other.crop.commonName === name).length > 1;
  if (!isRepeated) return name;
  return t('bed.placement.crop_label', {
    name,
    x: Math.round(crop.position.x),
    y: Math.round(crop.position.y)
  });
}

export function sowingLimitMessage(
  { crop: { crop }, limit, day }: SowingLimitBreach<DetailedCrop>,
  selected: readonly DetailedCrop[],
  today: string
): string {
  return t(LIMIT_KEYS[limit], {
    name: cropLabel(crop, selected),
    day: formatCalendarDay(day, today)
  });
}
