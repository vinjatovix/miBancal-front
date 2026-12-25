import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import {
  isLogScope,
  isLogType,
  LOG_SCOPES,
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

export function toLogEntryView(
  entry: CultivationLogEntry,
  names: LogNames
): LogEntryView {
  return {
    id: entry.id,
    date: entry.date,
    type: isLogType(entry.type) ? entry.type : UNKNOWN_LOG_VALUE,
    scope: isLogScope(entry.scope) ? entry.scope : UNKNOWN_LOG_VALUE,
    bed: bedState(entry.bedId, entry, names),
    ...subjectOf(entry, names),
    details: detailRowsOf(entry, names),
    notes: entry.notes
  };
}
