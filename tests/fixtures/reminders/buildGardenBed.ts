import type { Bed } from '../../../src/types/Bed/Bed';
import type { PlantInstanceResponse } from '../../../src/types/PlantInstance/PlantInstance';
import { buildBed } from '../beds/buildBed';
import { buildPlantInstance } from '../plantInstances/buildPlantInstance';
import { REMINDER_BED_ID, REMINDER_CROP_ID } from './buildReminder';

export const TOMATO_PLANT_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
export const LETTUCE_PLANT_ID = '8a1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6e';
export const SECOND_TOMATO_CROP_ID = '2a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5e';
export const HARVESTED_CROP_ID = '3a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5f';

export function buildGardenCrop(
  overrides: Partial<PlantInstanceResponse> = {}
): PlantInstanceResponse {
  return buildPlantInstance({
    id: REMINDER_CROP_ID,
    bedId: REMINDER_BED_ID,
    plantId: TOMATO_PLANT_ID,
    growthStatus: 'growing',
    instanceStatus: 'active',
    sownAt: '2026-10-01',
    variety: 'San Marzano',
    ...overrides
  });
}

export function buildGardenBed(overrides: Partial<Bed> = {}): Bed {
  return buildBed({
    id: REMINDER_BED_ID,
    name: 'Bancal Sur',
    plantInstances: [buildGardenCrop()],
    ...overrides
  });
}
