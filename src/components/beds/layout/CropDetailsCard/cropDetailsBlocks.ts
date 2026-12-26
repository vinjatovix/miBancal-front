import '../../../../i18n/messages/cropDetails';
import { t } from '../../../../i18n/core/t';
import type { CropDetails } from './cropDetailsTypes';

interface CropOfPlant {
  readonly crop: { readonly plantId: string };
}

interface CropWithHole {
  readonly details: Pick<CropDetails, 'holeId'>;
}

export function seedLotBlockReason(
  crops: readonly CropOfPlant[],
  hasSeedlings: boolean
): string | undefined {
  if (new Set(crops.map(({ crop }) => crop.plantId)).size > 1) {
    return t('cropDetails.lot.blocked_plants');
  }
  return hasSeedlings ? t('cropDetails.lot.blocked_seedling') : undefined;
}

export function seedlingBlockReason(
  crops: readonly CropWithHole[]
): string | undefined {
  return crops.some(({ details }) => details.holeId !== null)
    ? t('cropDetails.seedling.blocked_hole')
    : undefined;
}
