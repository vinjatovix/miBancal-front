import {
  toLogEntryView,
  type LogEntryContext
} from '../../../src/pages/cultivationLog/utils/logEntryView';
import type { LogNames } from '../../../src/pages/cultivationLog/utils/logNames';
import type { CultivationLogEntry } from '../../../src/types/CultivationLog/CultivationLogEntry';
import { buildLogNames } from './buildLogNames';

export function buildLogEntryView(
  entry: CultivationLogEntry,
  names: LogNames = buildLogNames(),
  context?: LogEntryContext
) {
  return toLogEntryView(entry, names, context);
}
