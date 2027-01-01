import { latestDayOnEarth } from '../../../shared/utils/calendarDay';
import { cropEnteredAt } from '../../../shared/utils/cropEnteredAt';
import {
  activeCropsOf,
  compareBeds,
  groupCropsByPlant,
  toBedOption,
  toCropOption,
  type BedOption,
  type CropGroup,
  type CropOption
} from '../../../shared/utils/gardenLookup';
import type { Bed } from '../../../types/Bed/Bed';
import type { Location } from '../../../types/Location/Location';
import type { CropHistoryEntry } from '../../../types/PlantInstance/CropHistory';
import type { PlantSummary } from '../../../types/Plants/PlantSummary';

export interface LogCrop extends CropOption {
  readonly isRetired: boolean;
  readonly isOffered: boolean;
  readonly enteredAt: string;
  readonly movedAwayAt?: string;
  readonly lastKnownDay?: string;
}

export type LogCropGroup = CropGroup<LogCrop>;

export const NAME_STATUSES = {
  found: 'found',
  loading: 'loading',
  unavailable: 'unavailable'
} as const;

export type NameState<T> =
  | { readonly status: typeof NAME_STATUSES.found; readonly value: T }
  | { readonly status: typeof NAME_STATUSES.loading }
  | { readonly status: typeof NAME_STATUSES.unavailable };

export const LOG_GARDEN_STATUSES = {
  loading: 'loading',
  error: 'error',
  success: 'success'
} as const;

export type LogGardenStatus =
  (typeof LOG_GARDEN_STATUSES)[keyof typeof LOG_GARDEN_STATUSES];

export interface LogGardenSources {
  readonly beds: readonly Bed[];
  readonly kept: readonly CropHistoryEntry[];
  readonly discarded: readonly CropHistoryEntry[];
  readonly plants: ReadonlyMap<string, PlantSummary>;
  readonly locationsById?: ReadonlyMap<string, Location>;
}

export interface LogGardenIndex {
  readonly beds: readonly BedOption[];
  readonly bedsById: ReadonlyMap<string, BedOption>;
  readonly cropsById: ReadonlyMap<string, LogCrop>;
  readonly activeGroups: readonly LogCropGroup[];
  readonly retiredGroups: readonly LogCropGroup[];
  readonly speciesByBed: ReadonlyMap<string, readonly string[]>;
}

const STILL_OPEN = '9999-12-31';

function groupBy<T>(
  items: readonly T[],
  keyOf: (item: T) => string
): ReadonlyMap<string, readonly T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const members = groups.get(key);
    if (members) {
      members.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return groups;
}

function compareStays(left: CropHistoryEntry, right: CropHistoryEntry): number {
  return (
    left.enteredAt.localeCompare(right.enteredAt) ||
    (left.endedAt ?? STILL_OPEN).localeCompare(right.endedAt ?? STILL_OPEN) ||
    Number(left.endReason !== 'transplanted') -
      Number(right.endReason !== 'transplanted')
  );
}

function lastKnownDayOf(
  stays: readonly CropHistoryEntry[],
  lastStay: CropHistoryEntry
): string | undefined {
  const removedAt =
    lastStay.removedAt ?? stays.find((stay) => stay.removedAt)?.removedAt;
  if (removedAt === undefined) return undefined;
  return lastStay.endedAt ?? latestDayOnEarth(removedAt);
}

function toRetiredCrop(
  stays: readonly CropHistoryEntry[],
  isOffered: boolean,
  plants: ReadonlyMap<string, PlantSummary>
): LogCrop {
  const lastStay = stays.reduce((latest, stay) =>
    compareStays(latest, stay) < 0 ? stay : latest
  );
  return {
    id: lastStay.plantInstanceId,
    bedId: lastStay.bedId,
    plantId: lastStay.plantId,
    plantName: plants.get(lastStay.plantId)?.identity.name.primary,
    sownAt: lastStay.sownAt,
    position: lastStay.position,
    isLiving: false,
    isRetired: true,
    isOffered,
    enteredAt: lastStay.enteredAt,
    movedAwayAt:
      lastStay.endReason === 'transplanted' ? lastStay.endedAt : undefined,
    lastKnownDay: lastKnownDayOf(stays, lastStay)
  };
}

function retiredCropsOf(
  { kept, discarded, plants }: LogGardenSources,
  activeIds: ReadonlySet<string>
): readonly LogCrop[] {
  const keptIds = new Set(kept.map((stay) => stay.plantInstanceId));
  const staysByCrop = groupBy(
    [...kept, ...discarded],
    (stay) => stay.plantInstanceId
  );
  return [...staysByCrop.entries()]
    .filter(([id]) => !activeIds.has(id))
    .map(([id, stays]) => toRetiredCrop(stays, keptIds.has(id), plants));
}

function groupByBedAndPlant(
  crops: readonly LogCrop[],
  beds: readonly BedOption[],
  keyPrefix: string
): readonly LogCropGroup[] {
  const cropsByBed = groupBy(crops, (crop) => crop.bedId);
  return beds.flatMap((bed) =>
    groupCropsByPlant(cropsByBed.get(bed.id) ?? []).map((group) => ({
      ...group,
      key: [keyPrefix, bed.id, group.key].join('|')
    }))
  );
}

function speciesOfEachBed(
  activeCrops: readonly LogCrop[],
  kept: readonly CropHistoryEntry[]
): ReadonlyMap<string, readonly string[]> {
  const occupants = groupBy(
    [...activeCrops, ...kept],
    (occupant) => occupant.bedId
  );
  return new Map(
    [...occupants.entries()].map(([bedId, members]) => [
      bedId,
      [...new Set(members.map((member) => member.plantId))]
    ])
  );
}

export function buildLogGardenIndex(sources: LogGardenSources): LogGardenIndex {
  const beds = sources.beds
    .filter((bed) => bed.deleted !== true)
    .map((bed) =>
      toBedOption(
        bed,
        sources.locationsById?.get(bed.locationId ?? '')?.ownerUsername
      )
    )
    .sort(compareBeds);
  const activeCrops = activeCropsOf(sources.beds).map((crop): LogCrop => ({
    ...toCropOption(crop, sources.plants),
    isRetired: false,
    isOffered: true,
    enteredAt: cropEnteredAt(crop)
  }));
  const activeIds = new Set(activeCrops.map((crop) => crop.id));
  const retiredCrops = retiredCropsOf(sources, activeIds);
  return {
    beds,
    bedsById: new Map(beds.map((bed) => [bed.id, bed])),
    cropsById: new Map(
      [...activeCrops, ...retiredCrops].map((crop) => [crop.id, crop])
    ),
    activeGroups: groupByBedAndPlant(activeCrops, beds, 'active'),
    retiredGroups: groupByBedAndPlant(
      retiredCrops.filter((crop) => crop.isOffered),
      beds,
      'retired'
    ),
    speciesByBed: speciesOfEachBed(activeCrops, sources.kept)
  };
}
