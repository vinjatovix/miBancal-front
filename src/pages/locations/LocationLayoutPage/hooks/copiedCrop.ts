import {
  CROP_ORIGINS,
  cropOriginOf,
  effectiveOrigin
} from '../../../../shared/utils/cropOrigin';
import { plannedDayOf } from '../../../../shared/utils/plannedCrop';
import type {
  CropPlacementItem,
  LayoutCreateInput
} from '../../../../types/PlantInstance/plantPlacementTypes';

type CopiedCropData = Omit<LayoutCreateInput, 'bedId' | 'position' | 'holeId'>;

export function copiedCrop(
  crop: CropPlacementItem,
  today: string,
  deletedLotIds: ReadonlySet<string> | undefined
): CopiedCropData {
  const { plantId, commonName, scientificName, vitalRadius } = crop;
  const { seedLotId, variety } = crop;
  const sownAt = plannedDayOf(crop, today) ?? today;
  const origin = effectiveOrigin(cropOriginOf(crop), sownAt, today);
  return {
    plantId,
    commonName,
    scientificName,
    vitalRadius,
    sownAt,
    ...(seedLotId && !deletedLotIds?.has(seedLotId) && { seedLotId }),
    ...(variety && { variety }),
    ...(origin === CROP_ORIGINS.seed && { sownHere: true })
  };
}
