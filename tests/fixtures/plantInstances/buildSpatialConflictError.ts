import type {
  SpatialConflictErrorDetail,
  SpatialConflictErrorPayload
} from '../../../src/types/PlantInstance/PlantInstance';

export function buildSpatialConflictError(
  errors?: SpatialConflictErrorDetail,
  message = 'Spatial conflict'
): SpatialConflictErrorPayload {
  return errors === undefined ? { message } : { message, errors };
}
