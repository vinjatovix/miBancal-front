import type {
  CultivationLogEntry,
  CultivationLogPage
} from '../../../src/types/CultivationLog/CultivationLogEntry';

export function buildCultivationLogPage(
  data: readonly CultivationLogEntry[],
  nextCursor?: string
): CultivationLogPage {
  return {
    data,
    pagination: { limit: 25, ...(nextCursor ? { nextCursor } : {}) }
  };
}
