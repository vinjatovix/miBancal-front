import { vi } from 'vitest';

import type { CropSeedlingControl } from '../../src/components/beds/layout/CropDetailsCard/BoughtSeedlingFields';
import type { CropDetailsCardProps } from '../../src/components/beds/layout/CropDetailsCard/CropDetailsCard';
import type { CropSeedLotControl } from '../../src/components/beds/layout/CropDetailsCard/CropSeedLotField';
import {
  CROP_DETAILS_STATUSES,
  type CropFlagControl,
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

export function buildFlagControl(
  overrides: Partial<CropFlagControl> = {}
): CropFlagControl {
  return { isChecked: false, isMixed: false, onChange: vi.fn(), ...overrides };
}

export function buildSeedlingControl(
  overrides: Partial<CropSeedlingControl> = {}
): CropSeedlingControl {
  const { mark = buildFlagControl() } = overrides;
  return {
    mark,
    showsData: mark.isChecked,
    plantedDay: buildFieldControl(),
    estimated: buildFlagControl(),
    removesLot: false,
    blockReason: undefined,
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
    seedling: buildSeedlingControl(),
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
