import type { I18nKey } from '../../../../i18n/core/types';
import { isKnownBedShapeKind } from '../../../../types/Bed/BedShape';

export interface DuplicationBlockInput {
  readonly hasPositionChanges: boolean;
  readonly hasPlantingChanges: boolean;
  readonly isSaving: boolean;
  readonly shapeKind: string;
  readonly isPlaced: boolean;
}

export function duplicationBlockedKey(
  input: DuplicationBlockInput
): I18nKey | null {
  if (!input.isPlaced) return 'bed.duplicate.blocked_unplaced';
  if (input.isSaving) return 'bed.duplicate.blocked_saving';
  if (input.hasPositionChanges || input.hasPlantingChanges) {
    return 'bed.duplicate.blocked_unsaved';
  }
  if (!isKnownBedShapeKind(input.shapeKind)) {
    return 'bed.duplicate.blocked_shape';
  }
  return null;
}
