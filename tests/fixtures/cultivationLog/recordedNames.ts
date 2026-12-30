import type { CultivationLogEntry } from '../../../src/types/CultivationLog/CultivationLogEntry';
import { LOG_TYPES } from '../../../src/types/CultivationLog/cultivationLogValues';
import {
  buildEntryOfEachType,
  LOG_BEAN_ID,
  LOG_RETIRED_CROP_ID,
  LOG_TOMATO_ID
} from './buildCultivationLogEntry';

export const LOG_LOCATION_ID = '11111111-1111-4111-8111-111111111111';
const LOG_OTHER_RECORDED_CROP_ID = '6a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5f';

export const RECORDED_BED = {
  bedName: 'Bancal norte',
  locationName: 'Huerto de casa'
} as const;

export const RECORDED_CROPS = [
  { plantInstanceId: LOG_RETIRED_CROP_ID, plantId: LOG_TOMATO_ID },
  { plantInstanceId: LOG_OTHER_RECORDED_CROP_ID, plantId: LOG_BEAN_ID }
] as const;

const RECORDED_HANDOVER_NAMES = {
  ...RECORDED_BED,
  locationId: LOG_LOCATION_ID,
  cropsSnapshot: RECORDED_CROPS
} as const;

export const RECORDED_NAMES = {
  ...RECORDED_HANDOVER_NAMES,
  originBedName: 'Semillero'
} as const;

export function buildEntryOfEachTypeWithRecordedNames(): readonly CultivationLogEntry[] {
  return buildEntryOfEachType().map((entry) =>
    entry.type === LOG_TYPES.handover
      ? { ...entry, ...RECORDED_HANDOVER_NAMES }
      : { ...entry, ...RECORDED_NAMES }
  );
}
