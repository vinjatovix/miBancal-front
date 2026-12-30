import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import {
  LOG_SCOPES,
  LOG_TYPES
} from '../../../types/CultivationLog/cultivationLogValues';

export function recordedText(value: string | undefined): string | undefined {
  return value?.trim() || undefined;
}

export function recordedSpeciesId(
  entry: CultivationLogEntry
): string | undefined {
  if (entry.scope === LOG_SCOPES.instance) {
    return entry.cropsSnapshot?.find(
      (crop) => crop.plantInstanceId === entry.plantInstanceId
    )?.plantId;
  }
  if (entry.scope === LOG_SCOPES.crops) {
    return entry.cropsSnapshot?.[0]?.plantId;
  }
  return undefined;
}

export function isBedHandover(entry: CultivationLogEntry): boolean {
  return entry.type === LOG_TYPES.handover && entry.scope === LOG_SCOPES.bed;
}

export function recordedSpeciesIds(
  entry: CultivationLogEntry
): readonly string[] {
  if (entry.scope === LOG_SCOPES.instance) {
    const id = entry.cropsSnapshot?.find(
      (crop) => crop.plantInstanceId === entry.plantInstanceId
    )?.plantId;
    return id ? [id] : [];
  }
  if (entry.scope === LOG_SCOPES.crops || isBedHandover(entry)) {
    const plantIds = entry.cropsSnapshot?.map((crop) => crop.plantId);
    if (plantIds && plantIds.length > 0) {
      return [...new Set(plantIds)];
    }
  }
  return 'plantId' in entry && entry.plantId ? [entry.plantId] : [];
}
