import {
  groupCropsByPlant,
  type CropGroup,
  type CropOption
} from '../../../src/shared/utils/gardenLookup';
import { TOMATO_PLANT_ID } from './buildGardenBed';
import { REMINDER_BED_ID, REMINDER_CROP_ID } from './buildReminder';

export function buildCropOption(
  overrides: Partial<CropOption> = {}
): CropOption {
  return {
    id: REMINDER_CROP_ID,
    bedId: REMINDER_BED_ID,
    plantId: TOMATO_PLANT_ID,
    plantName: 'tomate',
    variety: 'San Marzano',
    sownAt: '2026-10-01',
    enteredAt: '2026-10-01',
    isLiving: true,
    ...overrides
  };
}

export function buildCropGroup(
  crops: readonly CropOption[] = [buildCropOption()]
): CropGroup {
  const [group] = groupCropsByPlant(crops);
  return group;
}
