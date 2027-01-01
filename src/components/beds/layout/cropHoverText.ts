import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { plantingRulesFor } from '../../../shared/utils/bedPlantingRules';
import { capitalizeFirstLetter } from '../../../shared/utils/capitalizeFirstLetter';
import {
  isFinalGrowthStatus,
  isLivingGrowthStatus
} from '../../../shared/utils/cropGrowthStatus';
import { occupiesBedSpace } from '../../../shared/utils/cropSpaceOccupancy';
import {
  plannedDayOf,
  plannedHoleDayOf
} from '../../../shared/utils/plannedCrop';
import type { HoleMark } from '../../../shared/utils/sowingHole/holeMarks';
import type { BedType } from '../../../types/Bed/Bed';
import type {
  CropGrowthStatusView,
  CropPlacementItem
} from '../../../types/PlantInstance/plantPlacementTypes';
import { plannedDayText, withPlannedDay } from './cropNodeStatus';

const HOVER_STATES = {
  living: 'living',
  unsaved: 'unsaved',
  harvested: 'harvested',
  dead: 'dead',
  unknown: 'unknown'
} as const;

type HoverState = (typeof HOVER_STATES)[keyof typeof HOVER_STATES];
type NamedState = Exclude<HoverState, typeof HOVER_STATES.living>;

const CROP_STATE_KEYS: Readonly<Record<NamedState, I18nKey>> = {
  unsaved: 'bed.placement.crop_hover.unsaved',
  harvested: 'bed.placement.crop_hover.harvested',
  dead: 'bed.placement.crop_hover.dead',
  unknown: 'bed.placement.crop_hover.unknown'
};

const HOLE_STATE_KEYS: Readonly<Record<NamedState, I18nKey>> = {
  unsaved: 'bed.placement.crop_hover.hole_unsaved',
  harvested: 'bed.placement.crop_hover.hole_harvested',
  dead: 'bed.placement.crop_hover.hole_dead',
  unknown: 'bed.placement.crop_hover.hole_unknown'
};

function vitalityOf(status: CropGrowthStatusView): HoverState {
  if (isLivingGrowthStatus(status)) return HOVER_STATES.living;
  if (status === 'harvested') return HOVER_STATES.harvested;
  return status === 'dead' ? HOVER_STATES.dead : HOVER_STATES.unknown;
}

function isUnsaved({ isNew, isJustPlaced }: CropPlacementItem): boolean {
  return isNew === true || isJustPlaced === true;
}

function stateOf(crops: readonly CropPlacementItem[]): HoverState {
  const [vitality, ...others] = new Set(
    crops.map(({ growthStatus }) => vitalityOf(growthStatus))
  );
  if (others.length > 0) return HOVER_STATES.living;
  return vitality === HOVER_STATES.living && crops.every(isUnsaved)
    ? HOVER_STATES.unsaved
    : vitality;
}

function namedText(commonName: string, detail: string): string {
  return t('bed.placement.crop_hover.text', {
    name: capitalizeFirstLetter(commonName),
    detail
  });
}

function stateText(
  state: NamedState,
  crop: CropPlacementItem,
  bedType: BedType | undefined
): string {
  const text = t(CROP_STATE_KEYS[state]);
  const takesSpace =
    isFinalGrowthStatus(crop.growthStatus) &&
    occupiesBedSpace(crop) &&
    plantingRulesFor(bedType).enforcesSpacing;
  return takesSpace
    ? t('bed.placement.crop_hover.takes_space', { state: text })
    : text;
}

export function cropHoverText(
  crop: CropPlacementItem,
  today: string,
  bedType?: BedType
): string {
  const state = stateOf([crop]);
  const plannedDay = plannedDayOf(crop, today);
  if (state !== HOVER_STATES.living) {
    return namedText(
      crop.commonName,
      withPlannedDay(stateText(state, crop, bedType), plannedDay, today)
    );
  }
  return plannedDay === null
    ? capitalizeFirstLetter(crop.commonName)
    : namedText(crop.commonName, plannedDayText(plannedDay, today));
}

function seedCountText(count: number): string {
  return count === 1
    ? t('bed.placement.crop_hover.hole_one')
    : t('bed.placement.crop_hover.hole', { count: String(count) });
}

export function holeHoverText(
  { crops, count }: HoleMark,
  today: string
): string {
  const state = stateOf(crops);
  const hole = seedCountText(count);
  const detail =
    state === HOVER_STATES.living
      ? hole
      : t('bed.placement.crop_hover.hole_with_state', {
          hole,
          state: t(HOLE_STATE_KEYS[state])
        });
  return namedText(
    crops[0].commonName,
    withPlannedDay(detail, plannedHoleDayOf(crops, today), today)
  );
}
