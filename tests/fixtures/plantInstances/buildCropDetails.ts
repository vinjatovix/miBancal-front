import type { CropDetails } from '../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';

export function buildCropDetails(
  overrides: Partial<CropDetails> = {}
): CropDetails {
  return {
    sownAt: '2026-11-07',
    firstTransplantAt: null,
    lastTransplantAt: null,
    sownHere: false,
    boughtSeedling: null,
    germinatedAt: null,
    arrival: null,
    version: 1,
    seedLotId: null,
    variety: null,
    notes: null,
    holeId: null,
    ...overrides
  };
}
