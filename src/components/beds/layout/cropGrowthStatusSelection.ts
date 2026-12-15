import type { CropGrowthStatus } from '../../../types/PlantInstance/PlantInstance';
import type { CropGrowthStatusView } from '../../../types/PlantInstance/plantPlacementTypes';
import {
  isFinalGrowthStatus,
  isKnownGrowthStatus,
  isLivingGrowthStatus
} from '../../../shared/utils/cropGrowthStatus';

export interface SelectedCropStatus {
  readonly name: string;
  readonly status: CropGrowthStatusView;
}

export interface CropGrowthStatusSummary {
  readonly editable: readonly CropGrowthStatus[];
  readonly shared: CropGrowthStatus | null;
  readonly hasUnknown: boolean;
}

export type CropGrowthStatusSelection = 'ignore' | 'confirm' | 'apply';

export function summarizeCropGrowthStatuses(
  statuses: readonly CropGrowthStatusView[]
): CropGrowthStatusSummary {
  const editable = statuses.filter(isKnownGrowthStatus);
  const [first] = editable;
  const shared =
    first !== undefined && editable.every((status) => status === first)
      ? first
      : null;
  return {
    editable,
    shared,
    hasUnknown: editable.length < statuses.length
  };
}

export function resolveCropGrowthStatusSelection(
  current: readonly CropGrowthStatus[],
  next: CropGrowthStatus
): CropGrowthStatusSelection {
  if (current.every((status) => status === next)) return 'ignore';
  return isFinalGrowthStatus(next) && current.some(isLivingGrowthStatus)
    ? 'confirm'
    : 'apply';
}
