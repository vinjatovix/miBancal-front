import type { CropDetails } from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { PlantInstanceResponse } from '../../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  NewCrop
} from '../../../../../types/PlantInstance/plantPlacementTypes';
import type {
  CropCorrection,
  CropCorrections,
  CropDetailsById
} from '../layoutPlantingDraftCorrections';

const NO_SERVER_VERSION = Number.POSITIVE_INFINITY;

export interface DetailedCrop {
  readonly crop: CropPlacementItem;
  readonly details: CropDetails;
  readonly saved?: CropDetails;
}

type LotAndTexts = 'seedLotId' | 'variety' | 'notes';

function lotAndTextsOf({
  seedLotId,
  variety,
  notes
}: Pick<NewCrop, LotAndTexts>): Pick<CropDetails, LotAndTexts> {
  return {
    seedLotId: seedLotId ?? null,
    variety: variety ?? null,
    notes: notes ?? null
  };
}

export function serverCropDetails(
  instance: PlantInstanceResponse
): CropDetails {
  const { sownAt, transplants, transplantedAt, version } = instance;
  return {
    sownAt,
    firstTransplantAt:
      transplants?.[0]?.transplantedAt ?? transplantedAt ?? null,
    lastTransplantAt: transplantedAt ?? null,
    plantedAt: instance.boughtSeedling?.plantedAt ?? null,
    germinatedAt: instance.germinatedAt ?? null,
    version,
    ...lotAndTextsOf(instance)
  };
}

function newCropDetails(crop: NewCrop): CropDetails {
  return {
    sownAt: crop.sownAt,
    firstTransplantAt: null,
    lastTransplantAt: null,
    plantedAt: null,
    germinatedAt: null,
    version: NO_SERVER_VERSION,
    ...lotAndTextsOf(crop)
  };
}

function withCorrection(
  details: CropDetails,
  correction: CropCorrection | undefined
): CropDetails {
  return correction ? { ...details, ...correction.changes } : details;
}

export function detailedCropsOf(
  crops: readonly CropPlacementItem[],
  created: readonly NewCrop[],
  detailsById: CropDetailsById,
  corrections: CropCorrections
): readonly DetailedCrop[] {
  const createdById = new Map(created.map((crop) => [crop.id, crop]));
  return crops.flatMap((crop) => {
    const newCrop = createdById.get(crop.id);
    const saved = newCrop ? undefined : detailsById.get(crop.id);
    const uncorrected = newCrop ? newCropDetails(newCrop) : saved;
    if (!uncorrected) return [];
    const details = withCorrection(uncorrected, corrections.get(crop.id));
    return [{ crop, details, saved }];
  });
}
