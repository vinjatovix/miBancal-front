import { personName, sharedBadge } from '../../../shared/utils/gardenSharing';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import type { Location } from '../../../types/Location/Location';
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
  readonly currentUserId?: string;
}

export interface LogEntryView {
  readonly id: string;
  readonly date: string;
  readonly type: Known<LogType>;
  readonly scope: Known<LogScope>;
  readonly bed: NameState<LogBedName>;
  readonly crop?: NameState<LogCrop>;
  readonly species?: NameState<string>;
  readonly details: readonly LogDetailRow[];
  readonly notes?: string;
  readonly sharingBadge?: string;
  readonly ownerUsername?: string;
  readonly locationName?: string;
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

function subjectOf(
  entry: CultivationLogEntry,
  names: LogNames
): Pick<LogEntryView, 'crop' | 'species'> {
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
  const isShared = entry.permission === 'editor';
  const location = entry.locationId
    ? context?.locationsById?.get(entry.locationId)
    : undefined;
  const ownerUsername = personName(location?.ownerUsername);
  const locationName = entry.locationName ?? location?.name;
  const sharingBadge = isShared
    ? sharedBadge(location?.ownerUsername)
    : undefined;
  const recordedBy = personName(entry.recordedBy);
  const canDelete = canDeleteEntry(
    entry,
    isShared,
    context?.currentUsername ?? context?.currentUserId
  );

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
    ownerUsername,
    locationName,
    recordedBy,
    canDelete
  };
}
