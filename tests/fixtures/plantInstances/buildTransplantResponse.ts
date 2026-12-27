import type {
  PlantInstanceResponse,
  TransplantPlantInstancesRequest
} from '../../../src/types/PlantInstance/PlantInstance';
import { buildPlantInstance } from './buildPlantInstance';

const ORIGIN_BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';
const TARGET_BED_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const CROP_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const TRANSPLANT_DAY = '2026-12-21';

export function buildTransplantRequestBody(
  overrides: Partial<TransplantPlantInstancesRequest> = {}
): TransplantPlantInstancesRequest {
  return {
    transplantedAt: TRANSPLANT_DAY,
    items: [
      {
        id: CROP_ID,
        version: 1,
        bedId: TARGET_BED_ID,
        position: { x: 40, y: 25 }
      }
    ],
    ...overrides
  };
}

export function buildTransplantResponse(
  overrides: Partial<PlantInstanceResponse> = {}
): PlantInstanceResponse {
  return buildPlantInstance({
    id: CROP_ID,
    bedId: TARGET_BED_ID,
    transplantedAt: TRANSPLANT_DAY,
    version: 2,
    transplants: [
      {
        transplantedAt: TRANSPLANT_DAY,
        fromBedId: ORIGIN_BED_ID,
        toBedId: TARGET_BED_ID
      }
    ],
    ...overrides
  });
}
