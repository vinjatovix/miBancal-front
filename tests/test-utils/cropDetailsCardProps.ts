import { vi } from 'vitest';

import type { CropDetailsCardProps } from '../../src/components/beds/layout/CropDetailsCard/CropDetailsCard';
import type { CropSeedLotControl } from '../../src/components/beds/layout/CropDetailsCard/CropSeedLotField';
import {
  CROP_DETAILS_STATUSES,
  type CropFlagControl,
  type CropTextControl
} from '../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { CropOriginControl } from '../../src/components/beds/layout/CropOriginFields/CropOriginFields';
import { CROP_ORIGINS } from '../../src/shared/utils/cropOrigin';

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

export function buildFlagControl(
  overrides: Partial<CropFlagControl> = {}
): CropFlagControl {
  return { isChecked: false, isMixed: false, onChange: vi.fn(), ...overrides };
}

export function buildOriginControl(
  overrides: Partial<CropOriginControl> = {}
): CropOriginControl {
  const { value = CROP_ORIGINS.other } = overrides;
  return {
    value,
    onChange: vi.fn(),
    hint: undefined,
    blockReason: undefined,
    optionBlocks: {},
    notices: {},
    showsSeedling: value === CROP_ORIGINS.boughtSeedling,
    plantedDay: buildFieldControl(),
    estimated: buildFlagControl(),
    nursery: buildFieldControl(),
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
    arrival: null,
    sowingDay: buildFieldControl({ value: '2026-12-04' }),
    origin: buildOriginControl(),
    seedLot: buildSeedLotControl(),
    variety: buildFieldControl(),
    notes: buildFieldControl(),
    today: '2026-12-25',
    onUndo: vi.fn(),
    ...overrides
  };
}
