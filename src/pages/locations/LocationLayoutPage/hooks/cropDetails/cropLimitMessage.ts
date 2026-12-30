import '../../../../../i18n/messages/cropDetails';
import { t } from '../../../../../i18n/core/t';
import type { I18nKey } from '../../../../../i18n/core/types';
import {
  PLANTING_LIMITS,
  SOWING_LIMITS,
  type LimitBreach,
  type PlantingLimit,
  type SowingLimit
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsLimits';
import { formatCalendarDay } from '../../../../../shared/utils/calendarDay';
import type { CropPlacementItem } from '../../../../../types/PlantInstance/plantPlacementTypes';
import type { DetailedCrop } from './cropDetailsOf';

const SOWING_LIMIT_KEYS: Record<SowingLimit, I18nKey> = {
  [SOWING_LIMITS.transplant]: 'cropDetails.limit.sown_transplant',
  [SOWING_LIMITS.planted]: 'cropDetails.limit.sown_planted',
  [SOWING_LIMITS.germinated]: 'cropDetails.limit.sown_germinated',
  [SOWING_LIMITS.arrival]: 'cropDetails.limit.sown_arrival'
};

const PLANTING_LIMIT_KEYS: Record<PlantingLimit, I18nKey> = {
  [PLANTING_LIMITS.transplant]: 'cropDetails.limit.planted_transplant',
  [PLANTING_LIMITS.sown]: 'cropDetails.limit.planted_sown'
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

function limitMessage(
  key: I18nKey,
  { crop: { crop }, day }: LimitBreach<DetailedCrop, unknown>,
  selected: readonly DetailedCrop[],
  today: string
): string {
  return t(key, {
    name: cropLabel(crop, selected),
    day: formatCalendarDay(day, today)
  });
}

export function sowingLimitMessage(
  breach: LimitBreach<DetailedCrop, SowingLimit>,
  selected: readonly DetailedCrop[],
  today: string
): string {
  return limitMessage(SOWING_LIMIT_KEYS[breach.limit], breach, selected, today);
}

export function plantingLimitMessage(
  breach: LimitBreach<DetailedCrop, PlantingLimit>,
  selected: readonly DetailedCrop[],
  today: string
): string {
  return limitMessage(
    PLANTING_LIMIT_KEYS[breach.limit],
    breach,
    selected,
    today
  );
}
