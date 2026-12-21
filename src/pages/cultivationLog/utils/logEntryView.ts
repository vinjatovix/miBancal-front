import type { BedOption } from '../../../shared/utils/gardenLookup';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import {
  isLogScope,
  isLogType,
  type LogScope,
  type LogType
} from '../../../types/CultivationLog/cultivationLogValues';
import { detailRowsOf, type LogDetailRow } from './logDetailRows';
import type { LogCrop, NameState } from './logGarden';
import { bedState, cropState, speciesState, type LogNames } from './logNames';

export type Known<T extends string> = T | 'unknown';

export interface LogEntryView {
  readonly id: string;
  readonly date: string;
  readonly type: Known<LogType>;
  readonly scope: Known<LogScope>;
  readonly bed: NameState<BedOption>;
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

export function toLogEntryView(
  entry: CultivationLogEntry,
  names: LogNames
): LogEntryView {
  return {
    id: entry.id,
    date: entry.date,
    type: isLogType(entry.type) ? entry.type : 'unknown',
    scope: isLogScope(entry.scope) ? entry.scope : 'unknown',
    bed: bedState(entry.bedId, names),
    crop:
      entry.scope === 'instance'
        ? cropState(entry.plantInstanceId, names)
        : undefined,
    species: speciesOf(entry, names),
    details: detailRowsOf(entry, names),
    notes: entry.notes
  };
}
