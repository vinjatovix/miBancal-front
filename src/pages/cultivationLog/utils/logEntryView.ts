import { t } from '../../../i18n/core/t';
import { personName, sharedBadge } from '../../../shared/utils/gardenSharing';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import {
  LOCATION_PERMISSIONS,
  type Location
} from '../../../types/Location/Location';
import {
  isLogScope,
  isLogType,
  LOG_SCOPES,
  LOG_TYPES,
  type LogScope,
  type LogType
} from '../../../types/CultivationLog/cultivationLogValues';
import { detailRowsOf, type LogDetailRow } from './logDetailRows';
import { NAME_STATUSES, type LogCrop, type NameState } from './logGarden';
import {
  bedState,
  cropState,
  speciesState,
  type LogBedName,
  type LogNames
} from './logNames';
import { recordedSpeciesId } from './logRecordedNames';

export const UNKNOWN_LOG_VALUE = 'unknown';

export type Known<T extends string> = T | typeof UNKNOWN_LOG_VALUE;

export interface LogEntryContext {
  readonly locationsById?: ReadonlyMap<string, Location>;
  readonly currentUsername?: string;
}

export interface LogEntryView {
  readonly id: string;
  readonly date: string;
  readonly type: Known<LogType>;
  readonly scope: Known<LogScope>;
  readonly bed: NameState<LogBedName>;
  readonly crop?: NameState<LogCrop>;
  readonly species?: NameState<string>;
  readonly cropsCount?: number;
  readonly details: readonly LogDetailRow[];
  readonly notes?: string;
  readonly sharingBadge?: string;
  readonly recordedBy?: string;
  readonly canDelete?: boolean;
}

function speciesOf(
  entry: CultivationLogEntry,
  names: LogNames
): NameState<string> | undefined {
  const plantId = 'plantId' in entry ? entry.plantId : undefined;
  return plantId ? speciesState(plantId, names) : undefined;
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

function cropSetSubjectOf(
  entry: CultivationLogEntry,
  names: LogNames
): Pick<LogEntryView, 'species' | 'cropsCount'> {
  const species = cropSetSpeciesState(entry, names);
  const plantInstanceIds =
    'plantInstanceIds' in entry ? entry.plantInstanceIds : undefined;
  const cropsSnapshot =
    'cropsSnapshot' in entry ? entry.cropsSnapshot : undefined;
  const cropsCount = plantInstanceIds?.length ?? cropsSnapshot?.length;
  return { species, cropsCount };
}

function subjectOf(
  entry: CultivationLogEntry,
  names: LogNames
): Pick<LogEntryView, 'crop' | 'species' | 'cropsCount'> {
  if (!isLogScope(entry.scope)) return {};
  if (entry.scope === LOG_SCOPES.crops) {
    return cropSetSubjectOf(entry, names);
  }
  const species = speciesOf(entry, names);
  if (entry.scope !== LOG_SCOPES.instance) return { species };
  const crop = cropState(entry.plantInstanceId, names);
  const recordedId = recordedSpeciesId(entry);
  if (crop.status !== NAME_STATUSES.unavailable || recordedId === undefined) {
    return { crop, species };
  }
  const recordedSpecies = speciesState(recordedId, names);
  return recordedSpecies.status === NAME_STATUSES.found
    ? { species: recordedSpecies }
    : { crop: recordedSpecies, species };
}

function canDeleteEntry(
  entry: CultivationLogEntry,
  isShared: boolean,
  currentUsername?: string
): boolean {
  if (!isShared) return true;
  if (!currentUsername || entry.recordedBy !== currentUsername) return false;
  if (
    entry.type === LOG_TYPES.transplant &&
    entry.details.toBedId === undefined
  ) {
    return false;
  }
  return true;
}

export function toLogEntryView(
  entry: CultivationLogEntry,
  names: LogNames,
  context?: LogEntryContext
): LogEntryView {
  const isShared = entry.permission === LOCATION_PERMISSIONS.editor;
  const location = entry.locationId
    ? context?.locationsById?.get(entry.locationId)
    : undefined;
  const sharingBadge = isShared
    ? sharedBadge(location?.ownerUsername)
    : undefined;
  const currentUsername = context?.currentUsername;
  const recordedBy =
    entry.recordedBy && entry.recordedBy !== currentUsername
      ? personName(entry.recordedBy)
      : undefined;
  const canDelete = canDeleteEntry(entry, isShared, currentUsername);

  return {
    id: entry.id,
    date: entry.date,
    type: isLogType(entry.type) ? entry.type : UNKNOWN_LOG_VALUE,
    scope: isLogScope(entry.scope) ? entry.scope : UNKNOWN_LOG_VALUE,
    bed: bedState(entry.bedId, entry, names),
    ...subjectOf(entry, names),
    details: detailRowsOf(entry, names),
    notes: entry.notes,
    sharingBadge,
    recordedBy,
    canDelete
  };
}
