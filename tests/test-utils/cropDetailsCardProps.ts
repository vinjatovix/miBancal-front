import { vi } from 'vitest';

import type { CropDetailsCardProps } from '../../src/components/beds/layout/CropDetailsCard/CropDetailsCard';
import type { CropSeedLotControl } from '../../src/components/beds/layout/CropDetailsCard/CropSeedLotField';
import {
  CROP_DETAILS_STATUSES,
  type CropTextControl
} from '../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';

export function buildFieldControl(
  overrides: Partial<CropTextControl> = {}
): CropTextControl {
  return {
    value: '',
    isMixed: false,
    error: undefined,
    onChange: vi.fn(),
    ...overrides
  };
}

export function buildSeedLotControl(
  overrides: Partial<CropSeedLotControl> = {}
): CropSeedLotControl {
  return {
    value: '',
    isMixed: false,
    onChange: vi.fn(),
    blockReason: undefined,
    lots: [],
    hasLotsError: false,
    onRetryLots: vi.fn(),
    ...overrides
  };
}

export function buildCropDetailsCardProps(
  overrides: Partial<CropDetailsCardProps> = {}
): CropDetailsCardProps {
  return {
    cropCount: 3,
    status: CROP_DETAILS_STATUSES.ready,
    error: null,
    onRetry: vi.fn(),
    sowingDay: buildFieldControl({ value: '2026-12-04' }),
    seedLot: buildSeedLotControl(),
    variety: buildFieldControl(),
    notes: buildFieldControl(),
    today: '2026-12-25',
    isSaving: false,
    canApply: true,
    onApply: vi.fn(),
    ...overrides
  };
}
