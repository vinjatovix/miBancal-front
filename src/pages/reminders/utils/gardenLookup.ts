import {
  isLivingGrowthStatus,
  toCropGrowthStatusView
} from '../../../shared/utils/cropGrowthStatus';
import type { Bed } from '../../../types/Bed/Bed';
import type {
  Coordinates,
  PlantInstanceResponse
} from '../../../types/PlantInstance/PlantInstance';
import type { PlantLayoutInfo } from '../../../types/Plants/PlantLayoutInfo';

export interface BedOption {
  readonly id: string;
  readonly name: string;
  readonly locationName?: string;
}

export interface CropOption {
  readonly id: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly plantName?: string;
  readonly variety?: string;
  readonly sownAt: string;
  readonly position?: Coordinates;
  readonly isLiving: boolean;
}

export interface CropGroup {
  readonly key: string;
  readonly bedId: string;
  readonly plantName?: string;
  readonly variety?: string;
  readonly crops: readonly CropOption[];
}

export interface GardenIndex {
  readonly beds: readonly BedOption[];
  readonly bedsById: ReadonlyMap<string, BedOption>;
  readonly cropsById: ReadonlyMap<string, CropOption>;
  readonly livingCropGroupsByBed: ReadonlyMap<string, readonly CropGroup[]>;
}

function toBedOption(bed: Bed): BedOption {
  return {
    id: bed.id,
    name: bed.name,
    locationName: bed.location?.name ?? undefined
  };
}

function compareBeds(left: BedOption, right: BedOption): number {
  const byLocation = (left.locationName ?? '').localeCompare(
    right.locationName ?? '',
    'es'
  );
  return byLocation !== 0
    ? byLocation
    : left.name.localeCompare(right.name, 'es');
}

function toCropOption(
  crop: PlantInstanceResponse,
  plants: ReadonlyMap<string, PlantLayoutInfo>
): CropOption {
  return {
    id: crop.id,
    bedId: crop.bedId,
    plantId: crop.plantId,
    plantName: plants.get(crop.plantId)?.identity.name.primary,
    variety: crop.variety?.trim() || undefined,
    sownAt: crop.sownAt,
    position: crop.position,
    isLiving: isLivingGrowthStatus(toCropGrowthStatusView(crop.growthStatus))
  };
}

export function cropGroupKey(
  crop: Pick<CropOption, 'plantId' | 'variety'>
): string {
  return `${crop.plantId}|${crop.variety ?? ''}`;
}

function compareCrops(left: CropOption, right: CropOption): number {
  return (
    left.sownAt.localeCompare(right.sownAt) ||
    (left.position?.y ?? 0) - (right.position?.y ?? 0) ||
    (left.position?.x ?? 0) - (right.position?.x ?? 0) ||
    left.id.localeCompare(right.id)
  );
}

function compareGroups(left: CropGroup, right: CropGroup): number {
  if (left.plantName === undefined && right.plantName !== undefined) return 1;
  if (right.plantName === undefined && left.plantName !== undefined) return -1;
  return (
    (left.plantName ?? '').localeCompare(right.plantName ?? '', 'es') ||
    (left.variety ?? '').localeCompare(right.variety ?? '', 'es') ||
    left.key.localeCompare(right.key)
  );
}

export function groupCropsByPlant(
  crops: readonly CropOption[]
): readonly CropGroup[] {
  const byKey = new Map<string, CropOption[]>();
  for (const crop of crops) {
    const key = cropGroupKey(crop);
    const existing = byKey.get(key);
    if (existing) {
      existing.push(crop);
    } else {
      byKey.set(key, [crop]);
    }
  }
  return [...byKey.entries()]
    .map(([key, members]) => {
      const [first] = members;
      return {
        key,
        bedId: first.bedId,
        plantName: first.plantName,
        variety: first.variety,
        crops: [...members].sort(compareCrops)
      };
    })
    .sort(compareGroups);
}

function groupLivingByBed(
  crops: readonly CropOption[]
): ReadonlyMap<string, readonly CropGroup[]> {
  const byBed = new Map<string, CropOption[]>();
  for (const crop of crops.filter((option) => option.isLiving)) {
    const existing = byBed.get(crop.bedId);
    if (existing) {
      existing.push(crop);
    } else {
      byBed.set(crop.bedId, [crop]);
    }
  }
  return new Map(
    [...byBed.entries()].map(([bedId, bedCrops]) => [
      bedId,
      groupCropsByPlant(bedCrops)
    ])
  );
}

export function buildGardenIndex(
  beds: readonly Bed[],
  crops: readonly PlantInstanceResponse[],
  plants: ReadonlyMap<string, PlantLayoutInfo>
): GardenIndex {
  const bedOptions = beds
    .filter((bed) => bed.deleted !== true)
    .map(toBedOption)
    .sort(compareBeds);
  const cropOptions = crops.map((crop) => toCropOption(crop, plants));
  return {
    beds: bedOptions,
    bedsById: new Map(bedOptions.map((bed) => [bed.id, bed])),
    cropsById: new Map(cropOptions.map((crop) => [crop.id, crop])),
    livingCropGroupsByBed: groupLivingByBed(cropOptions)
  };
}
