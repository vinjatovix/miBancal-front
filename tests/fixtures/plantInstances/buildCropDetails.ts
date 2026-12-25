import type { CropDetails } from '../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';

export function buildCropDetails(
  overrides: Partial<CropDetails> = {}
): CropDetails {
  return {
    sownAt: '2026-11-07',
    firstTransplantAt: null,
    lastTransplantAt: null,
    plantedAt: null,
    germinatedAt: null,
    version: 1,
    ...overrides
  };
}
