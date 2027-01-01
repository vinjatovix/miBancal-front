import { t } from '../../../i18n/core/t';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import {
  LOG_GARDEN_STATUSES,
  NAME_STATUSES,
  type LogCrop,
  type NameState
} from './logGarden';
import type { LogNames } from './logNames';
import { joinedText, speciesText } from './logNameTexts';

export interface LogCropSet {
  readonly species?: NameState<string>;
  readonly cropsCount?: number;
}

function plantIdsFromSnapshot(
  snapshot: readonly { readonly plantId?: string }[] | undefined
): readonly string[] {
  if (!snapshot || snapshot.length === 0) return [];
  const validIds = snapshot
    .map((crop) => crop.plantId)
    .filter((id): id is string => Boolean(id));
  return [...new Set(validIds)];
}

function plantIdsFromGarden(
  plantInstanceIds: readonly string[] | undefined,
  names: LogNames
): readonly string[] {
  if (!plantInstanceIds || plantInstanceIds.length === 0) return [];
  const validIds = plantInstanceIds
    .map((id) => names.cropsById.get(id)?.plantId)
    .filter((id): id is string => Boolean(id));
  return [...new Set(validIds)];
}

function cropSetPlantIds(
  entry: CultivationLogEntry,
  names: LogNames
): readonly string[] {
  const fromSnapshot = plantIdsFromSnapshot(
    'cropsSnapshot' in entry ? entry.cropsSnapshot : undefined
  );
  if (fromSnapshot.length > 0) {
    return fromSnapshot;
  }

  const fromGarden = plantIdsFromGarden(
    'plantInstanceIds' in entry ? entry.plantInstanceIds : undefined,
    names
  );
  if (fromGarden.length > 0) {
    return fromGarden;
  }

  return 'plantId' in entry && entry.plantId ? [entry.plantId] : [];
}

function formatSpeciesNames(speciesNames: readonly string[]): string {
  if (speciesNames.length === 1) return speciesNames[0];
  if (speciesNames.length === 2) {
    return new Intl.ListFormat('es', {
      style: 'long',
      type: 'conjunction'
    }).format(speciesNames);
  }
  return t('cultivationLog.entry.speciesCount', {
    count: String(speciesNames.length)
  });
}

function cropSetSpeciesState(
  entry: CultivationLogEntry,
  names: LogNames
): NameState<string> | undefined {
  const plantIds = cropSetPlantIds(entry, names);
  if (plantIds.length === 0) return undefined;
  if (names.arePlantsLoading) {
    return { status: NAME_STATUSES.loading };
  }
  if (plantIds.length > 2) {
    return {
      status: NAME_STATUSES.found,
      value: t('cultivationLog.entry.speciesCount', {
        count: String(plantIds.length)
      })
    };
  }
  const foundNames: string[] = [];
  for (const plantId of plantIds) {
    const name = names.plantsById.get(plantId)?.identity.name.primary;
    if (name) foundNames.push(name);
  }
  if (foundNames.length === 0) {
    return { status: NAME_STATUSES.unavailable };
  }
  return {
    status: NAME_STATUSES.found,
    value: formatSpeciesNames(foundNames)
  };
}

export function cropSetSubjectOf(
  entry: CultivationLogEntry,
  names: LogNames
): LogCropSet {
  const species = cropSetSpeciesState(entry, names);
  const plantInstanceIds =
    'plantInstanceIds' in entry ? entry.plantInstanceIds : undefined;
  const cropsSnapshot =
    'cropsSnapshot' in entry ? entry.cropsSnapshot : undefined;
  const cropsCount = plantInstanceIds?.length ?? cropsSnapshot?.length;
  return { species, cropsCount };
}

function isGardenLoaded(names: LogNames): boolean {
  return (
    names.bedsStatus === LOG_GARDEN_STATUSES.success &&
    !names.areSharedBedsLoading &&
    !names.areCropsLoading
  );
}

function hasLeftForGood(crop: LogCrop | undefined): boolean {
  return crop?.isRetired === true && crop.movedAwayAt === undefined;
}

export function areCropsRetired(
  plantInstanceIds: readonly string[],
  names: LogNames
): boolean {
  return (
    isGardenLoaded(names) &&
    plantInstanceIds.every((id) => hasLeftForGood(names.cropsById.get(id)))
  );
}

export function cropSetSubjectText(
  species: NameState<string> | undefined,
  count?: number
): string {
  const speciesName = species
    ? speciesText(species)
    : t('cultivationLog.entry.plantUnavailable');
  const countText =
    count === 1
      ? t('cultivationLog.entry.plantCountOne')
      : t('cultivationLog.entry.plantCount', { count: String(count ?? 0) });
  return joinedText([speciesName, countText]);
}
