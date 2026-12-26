import '../../../../i18n/messages/cropDetails';
import { t } from '../../../../i18n/core/t';
import type { CropDetails } from './cropDetailsTypes';

interface CropWithLot {
  readonly crop: { readonly plantId: string };
  readonly details: Pick<CropDetails, 'plantedAt'>;
}

export function seedLotBlockReason(
  crops: readonly CropWithLot[]
): string | undefined {
  if (new Set(crops.map(({ crop }) => crop.plantId)).size > 1) {
    return t('cropDetails.lot.blocked_plants');
  }
  return crops.some(({ details }) => details.plantedAt !== null)
    ? t('cropDetails.lot.blocked_seedling')
    : undefined;
}
