import { personName, sharedBadge } from '../../../shared/utils/gardenSharing';
import type {
  CultivationLogEntry,
  PrickingOutEntry,
  TransplantEntry,
  TransplantSetEntry
} from '../../../types/CultivationLog/CultivationLogEntry';
import {
  LOCATION_PERMISSIONS,
  type Location
} from '../../../types/Location/Location';
import {
  isBedMoveLogType,
  isLogScope,
  isLogType,
  LOG_SCOPES,
  LOG_TYPES,
  type LogScope,
  type LogType
} from '../../../types/CultivationLog/cultivationLogValues';
import { areCropsRetired, cropSetSubjectOf } from './logCropSet';
import type { LogDetailRow } from './logDetailRow';
import { detailRowsOf } from './logDetailRows';
import { NAME_STATUSES, type LogCrop, type NameState } from './logGarden';
import { handoverOf, type LogHandover } from './logHandover';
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
  readonly areCropsRetired?: boolean;
  readonly handover?: LogHandover;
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

function subjectOf(
  entry: CultivationLogEntry,
  names: LogNames
): Pick<LogEntryView, 'crop' | 'species' | 'cropsCount' | 'areCropsRetired'> {
  if (!isLogScope(entry.scope)) return {};
  if (entry.scope === LOG_SCOPES.crops) {
    return {
      ...cropSetSubjectOf(entry, names),
      areCropsRetired: areCropsRetired(entry.plantInstanceIds ?? [], names)
    };
  }
  if (entry.type === LOG_TYPES.handover) {
    const handedId = recordedSpeciesId(entry);
    return handedId ? { species: speciesState(handedId, names) } : {};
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

function isBedMoveEntry(
  entry: CultivationLogEntry
): entry is TransplantEntry | TransplantSetEntry | PrickingOutEntry {
  return isBedMoveLogType(entry.type);
}

function canDeleteEntry(
  entry: CultivationLogEntry,
  isShared: boolean,
  currentUsername?: string
): boolean {
  if (entry.type === LOG_TYPES.handover) {
    return entry.permission === LOCATION_PERMISSIONS.owner;
  }
  if (!isShared) return true;
  if (!currentUsername || entry.recordedBy !== currentUsername) return false;
  return !isBedMoveEntry(entry) || entry.details.toBedId !== undefined;
}

function otherAuthorOf(
  { recordedBy }: CultivationLogEntry,
  currentUsername?: string
): string | undefined {
  return recordedBy === currentUsername ? undefined : personName(recordedBy);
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
  const handover = handoverOf(entry, names, currentUsername);
  const recordedBy = handover
    ? undefined
    : otherAuthorOf(entry, currentUsername);
  const canDelete = canDeleteEntry(entry, isShared, currentUsername);

  return {
    id: entry.id,
    date: entry.date,
    type: isLogType(entry.type) ? entry.type : UNKNOWN_LOG_VALUE,
    scope: isLogScope(entry.scope) ? entry.scope : UNKNOWN_LOG_VALUE,
    bed: bedState(entry.bedId, entry, names),
    ...subjectOf(entry, names),
    handover,
    details: detailRowsOf(entry, names),
    notes: entry.notes,
    sharingBadge,
    recordedBy,
    canDelete
  };
}
