import { t } from '../../../i18n/core/t';
import { tValue } from '../../../i18n/core/tValue';
import type { I18nKey } from '../../../i18n/core/types';
import { formatCalendarDay } from '../../../shared/utils/calendarDay';
import { isLivingGrowthStatus } from '../../../shared/utils/cropGrowthStatus';
import {
  plannedDayOf,
  type PlannableCrop
} from '../../../shared/utils/plannedCrop';
import type {
  CropGrowthStatusView,
  CropPlacementItem
} from '../../../types/PlantInstance/plantPlacementTypes';

type LabelledCrop = PlannableCrop &
  Pick<CropPlacementItem, 'commonName' | 'position' | 'saveConflict'>;

type ConflictRole = NonNullable<CropPlacementItem['saveConflict']> | 'none';

interface LabelKeysByVitality {
  readonly living: I18nKey;
  readonly withStatus: I18nKey;
}

const CROP_LABEL_KEYS: Readonly<Record<ConflictRole, LabelKeysByVitality>> = {
  none: {
    living: 'bed.placement.crop_label',
    withStatus: 'bed.placement.crop_label_with_status'
  },
  offending: {
    living: 'bed.placement.crop_label_conflict',
    withStatus: 'bed.placement.crop_label_conflict_with_status'
  },
  colliding: {
    living: 'bed.placement.crop_label_conflict_peer',
    withStatus: 'bed.placement.crop_label_conflict_peer_with_status'
  }
};

export function cropNodeStatusModifier(
  block: string,
  status: CropGrowthStatusView
): string {
  return isLivingGrowthStatus(status) ? '' : `${block}__node--${status}`;
}

export const PLANNED_NODE_CLASS = 'planned-crop-node';

export function plannedDayText(day: string, today: string): string {
  return t('bed.placement.planned_day', {
    day: formatCalendarDay(day, today)
  });
}

export function withPlannedDay(
  label: string,
  plannedDay: string | null,
  today: string
): string {
  if (plannedDay === null) return label;
  return t('bed.placement.label_with_planned_day', {
    label,
    planned: plannedDayText(plannedDay, today)
  });
}

function buildPlacedCropLabel(crop: LabelledCrop): string {
  const keys = CROP_LABEL_KEYS[crop.saveConflict ?? 'none'];
  const location = {
    name: crop.commonName,
    x: String(Math.round(crop.position.x)),
    y: String(Math.round(crop.position.y))
  };
  if (isLivingGrowthStatus(crop.growthStatus)) {
    return t(keys.living, location);
  }
  return t(keys.withStatus, {
    ...location,
    status: tValue('bed.placement.growthStatusValues', crop.growthStatus)
  });
}

export function buildCropNodeLabel(crop: LabelledCrop, today: string): string {
  return withPlannedDay(
    buildPlacedCropLabel(crop),
    plannedDayOf(crop, today),
    today
  );
}
