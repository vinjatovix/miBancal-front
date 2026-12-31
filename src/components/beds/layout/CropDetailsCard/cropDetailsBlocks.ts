import '../../../../i18n/messages/cropDetails';
import { t } from '../../../../i18n/core/t';
import {
  CROP_ORIGINS,
  type CropOrigin
} from '../../../../shared/utils/cropOrigin';
import type { CropDetails } from './cropDetailsTypes';

interface CropWithArrival {
  readonly details: Pick<CropDetails, 'arrival'>;
}

interface CropOfPlant extends CropWithArrival {
  readonly crop: { readonly plantId: string };
}

export interface SowingFacts {
  readonly hasSeedOfHole: boolean;
  readonly hasFutureSowing: boolean;
}

export type CropOriginBlocks = Partial<Record<CropOrigin, string>>;

function hasReceivedCrop(crops: readonly CropWithArrival[]): boolean {
  return crops.some(({ details }) => details.arrival !== null);
}

export function seedLotBlockReason(
  crops: readonly CropOfPlant[],
  hasSeedlings: boolean
): string | undefined {
  if (hasReceivedCrop(crops)) return t('cropDetails.lot.blocked_arrival');
  if (new Set(crops.map(({ crop }) => crop.plantId)).size > 1) {
    return t('cropDetails.lot.blocked_plants');
  }
  return hasSeedlings ? t('cropDetails.lot.blocked_seedling') : undefined;
}

export function originBlockReason(
  crops: readonly CropWithArrival[]
): string | undefined {
  return hasReceivedCrop(crops)
    ? t('cropDetails.origin.blocked_arrival')
    : undefined;
}

export function originOptionBlocks({
  hasSeedOfHole,
  hasFutureSowing
}: SowingFacts): CropOriginBlocks {
  return {
    ...(hasFutureSowing && {
      [CROP_ORIGINS.seed]: t('cropDetails.origin.blocked_future')
    }),
    ...(hasSeedOfHole && {
      [CROP_ORIGINS.boughtSeedling]: t('cropDetails.origin.blocked_hole')
    })
  };
}
