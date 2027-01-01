import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
import type {
  CultivationLogEntry,
  CultivationLogPage
} from '../../../src/types/CultivationLog/CultivationLogEntry';

export function buildCultivationLogPage(
  data: readonly CultivationLogEntry[],
  nextCursor?: string
): CultivationLogPage {
  return {
    data: data.map((entry) => ({
      permission: LOCATION_PERMISSIONS.owner,
      ...entry
    })),
    pagination: { limit: 25, ...(nextCursor ? { nextCursor } : {}) }
  };
}
