import { cropEnteredAt } from './cropEnteredAt';
import {
  isLivingGrowthStatus,
  toCropGrowthStatusView
} from './cropGrowthStatus';
import type { Bed } from '../../types/Bed/Bed';
import type {
  Location,
  LocationPermission
} from '../../types/Location/Location';
import type {
  Coordinates,
  PlantInstanceResponse
} from '../../types/PlantInstance/PlantInstance';

export interface NamedPlant {
  readonly identity: { readonly name: { readonly primary: string } };
}

export interface BedOption {
  readonly id: string;
  readonly name: string;
  readonly locationName?: string;
  readonly permission?: LocationPermission;
  readonly ownerUsername?: string;
}

export interface CropOption {
  readonly id: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly plantName?: string;
  readonly variety?: string;
  readonly sownAt: string;
  readonly enteredAt: string;
  readonly position?: Coordinates;
  readonly isLiving: boolean;
}

export interface CropGroup<T extends CropOption = CropOption> {
  readonly key: string;
  readonly bedId: string;
  readonly plantName?: string;
  readonly variety?: string;
  readonly crops: readonly T[];
}

export interface GardenIndex {
  readonly beds: readonly BedOption[];
  readonly bedsById: ReadonlyMap<string, BedOption>;
  readonly cropsById: ReadonlyMap<string, CropOption>;
  readonly livingCropGroupsByBed: ReadonlyMap<string, readonly CropGroup[]>;
}

export function toBedOption(bed: Bed, ownerUsername?: string): BedOption {
  return {
    id: bed.id,
    name: bed.name,
    locationName: bed.location?.name ?? undefined,
    ...(bed.permission !== undefined ? { permission: bed.permission } : {}),
    ...(typeof ownerUsername === 'string' && ownerUsername.length > 0
      ? { ownerUsername }
      : {})
  };
}

export function compareBeds(left: BedOption, right: BedOption): number {
  const byLocation = (left.locationName ?? '').localeCompare(
    right.locationName ?? '',
    'es'
  );
  return byLocation !== 0
    ? byLocation
    : left.name.localeCompare(right.name, 'es');
}

export function toCropOption(
  crop: PlantInstanceResponse,
  plants: ReadonlyMap<string, NamedPlant>
): CropOption {
  return {
    id: crop.id,
    bedId: crop.bedId,
    plantId: crop.plantId,
    plantName: plants.get(crop.plantId)?.identity.name.primary,
    variety: crop.variety?.trim() || undefined,
    sownAt: crop.sownAt,
    enteredAt: cropEnteredAt(crop),
    position: crop.position,
    isLiving: isLivingGrowthStatus(toCropGrowthStatusView(crop.growthStatus))
  };
}

export function activeCropsOf(beds: readonly Bed[]): PlantInstanceResponse[] {
  return beds
    .filter((bed) => bed.deleted !== true)
    .flatMap((bed) => bed.plantInstances)
    .filter(
      (crop): crop is PlantInstanceResponse =>
        typeof crop !== 'string' && crop.instanceStatus === 'active'
    );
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

export function groupCropsByPlant<T extends CropOption>(
  crops: readonly T[]
): readonly CropGroup<T>[] {
  const byKey = new Map<string, T[]>();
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
  plants: ReadonlyMap<string, NamedPlant>,
  locationsById?: ReadonlyMap<string, Location>
): GardenIndex {
  const bedOptions = beds
    .filter((bed) => bed.deleted !== true)
    .map((bed) =>
      toBedOption(bed, locationsById?.get(bed.locationId ?? '')?.ownerUsername)
    )
    .sort(compareBeds);
  const cropOptions = crops.map((crop) => toCropOption(crop, plants));
  return {
    beds: bedOptions,
    bedsById: new Map(bedOptions.map((bed) => [bed.id, bed])),
    cropsById: new Map(cropOptions.map((crop) => [crop.id, crop])),
    livingCropGroupsByBed: groupLivingByBed(cropOptions)
  };
}
