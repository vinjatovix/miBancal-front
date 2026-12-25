import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import { LOG_SCOPES } from '../../../types/CultivationLog/cultivationLogValues';

export function recordedText(value: string | undefined): string | undefined {
  return value?.trim() || undefined;
}

export function recordedSpeciesId(
  entry: CultivationLogEntry
): string | undefined {
  if (entry.scope !== LOG_SCOPES.instance) return undefined;
  return entry.cropsSnapshot?.find(
    (crop) => crop.plantInstanceId === entry.plantInstanceId
  )?.plantId;
}
