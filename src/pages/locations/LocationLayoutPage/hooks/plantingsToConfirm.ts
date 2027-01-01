import { CROP_DETAILS_STATUSES } from '../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { CultivationLogEntry } from '../../../../types/CultivationLog/CultivationLogEntry';
import { LOG_TYPES } from '../../../../types/CultivationLog/cultivationLogValues';
import type { DetailedCrop } from './cropDetails/cropDetailsOf';
import type { SelectedCropDetails } from './cropDetails/selectedCropDetails';

export interface PlantingToConfirm {
  readonly id: string;
  readonly bedId: string;
  readonly version: number;
  readonly plantedAt: string;
}

export interface PlantingRange {
  readonly from: string;
  readonly to: string;
}

type LoadedSelection = Pick<
  SelectedCropDetails,
  'cropIds' | 'crops' | 'status'
>;

function isEveryCropLoaded({
  cropIds,
  crops,
  status
}: LoadedSelection): boolean {
  return (
    status === CROP_DETAILS_STATUSES.ready && crops.length === cropIds.size
  );
}

function savedPlantingOf({
  crop,
  saved
}: DetailedCrop): readonly PlantingToConfirm[] {
  if (!saved?.boughtSeedling || saved.arrival) return [];
  const { version, boughtSeedling } = saved;
  return [
    {
      id: crop.id,
      bedId: crop.bedId,
      version,
      plantedAt: boughtSeedling.plantedAt
    }
  ];
}

export function plantingCandidates(
  selection: LoadedSelection,
  today: string
): readonly PlantingToConfirm[] {
  if (!isEveryCropLoaded(selection)) return [];
  return selection.crops
    .flatMap(savedPlantingOf)
    .filter(({ plantedAt }) => plantedAt <= today);
}

export function plantingRange(
  plantings: readonly PlantingToConfirm[]
): PlantingRange | null {
  if (plantings.length === 0) return null;
  const [{ plantedAt: firstRead }] = plantings;
  return plantings.reduce<PlantingRange>(
    ({ from, to }, { plantedAt }) => ({
      from: plantedAt < from ? plantedAt : from,
      to: plantedAt > to ? plantedAt : to
    }),
    { from: firstRead, to: firstRead }
  );
}

export function withoutLoggedPlantings(
  candidates: readonly PlantingToConfirm[],
  entries: readonly CultivationLogEntry[] | undefined
): readonly PlantingToConfirm[] {
  const loggedIds = new Set(
    (entries ?? []).flatMap((entry) =>
      entry.type === LOG_TYPES.seedlingPlanting ? entry.plantInstanceIds : []
    )
  );
  return candidates.filter(({ id }) => !loggedIds.has(id));
}
