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

type OptionalData =
  'seedLotId' | 'variety' | 'notes' | 'sownHere' | 'boughtSeedling' | 'holeId';

function optionalDataOf({
  seedLotId,
  variety,
  notes,
  sownHere,
  boughtSeedling,
  holeId
}: Pick<NewCrop, OptionalData>): Pick<CropDetails, OptionalData> {
  return {
    seedLotId: seedLotId ?? null,
    variety: variety ?? null,
    notes: notes ?? null,
    sownHere: sownHere ?? false,
    boughtSeedling: boughtSeedling ?? null,
    holeId: holeId ?? null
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
    germinatedAt: instance.germinatedAt ?? null,
    arrival: instance.arrival ?? null,
    version,
    ...optionalDataOf(instance)
  };
}

function newCropDetails(crop: NewCrop): CropDetails {
  return {
    sownAt: crop.sownAt,
    firstTransplantAt: null,
    lastTransplantAt: null,
    germinatedAt: null,
    arrival: null,
    version: NO_SERVER_VERSION,
    ...optionalDataOf(crop)
  };
}

function withCorrection(
  details: CropDetails,
  correction: CropCorrection | undefined
): CropDetails {
  if (!correction) return details;
  const { changes } = correction;
  return {
    ...details,
    ...changes,
    arrival:
      details.arrival && changes.sownAt !== undefined
        ? { arrivedAt: details.arrival.arrivedAt }
        : details.arrival
  };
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
