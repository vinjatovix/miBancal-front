import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import {
  SPATIAL_CONFLICT_CAUSES,
  type SpatialConflict
} from '../../../../shared/errors/spatialConflict';
import { formatDecimal } from '../../../../shared/utils/formatDecimal';
import {
  LAYOUT_SAVE_RESULTS,
  type LayoutSaveResult
} from './layoutSaveFailure';

export interface LayoutSaveFeedbackActions {
  readonly showErrorToast: (error: unknown, fallbackMessage?: string) => void;
  readonly showSuccessToast: (message: string) => void;
  readonly clearHistory: () => void;
}

function boundsMessage(conflict: SpatialConflict): string {
  if (!conflict.bedBoundsCm) return t('bed.placement.save_failure.bounds');
  return t('bed.placement.save_failure.bounds_with_size', {
    width: formatDecimal(conflict.bedBoundsCm.width),
    height: formatDecimal(conflict.bedBoundsCm.height)
  });
}

function distanceParams(
  conflict: SpatialConflict
): { readonly distance: string; readonly minRequired: string } | null {
  if (conflict.distanceCm === undefined) return null;
  if (conflict.minRequiredCm === undefined) return null;
  return {
    distance: formatDecimal(conflict.distanceCm),
    minRequired: formatDecimal(conflict.minRequiredCm)
  };
}

function internalMessage(conflict: SpatialConflict): string {
  const params = distanceParams(conflict);
  return params
    ? t('bed.placement.save_failure.internal_spacing_with_distance', params)
    : t('bed.placement.save_failure.internal_spacing');
}

function existingMessage(conflict: SpatialConflict): string {
  const params = distanceParams(conflict);
  return params
    ? t('bed.placement.save_failure.existing_spacing_with_distance', params)
    : t('bed.placement.save_failure.existing_spacing');
}

function spatialConflictMessage(conflict: SpatialConflict): string {
  if (conflict.cause === SPATIAL_CONFLICT_CAUSES.bounds)
    return boundsMessage(conflict);
  if (conflict.samePosition) {
    return t('bed.placement.save_failure.same_position');
  }
  if (conflict.cause === SPATIAL_CONFLICT_CAUSES.internal)
    return internalMessage(conflict);
  if (conflict.cause === SPATIAL_CONFLICT_CAUSES.existing)
    return existingMessage(conflict);
  return t('bed.placement.save_failure.general_conflict');
}

function conflictToast(message: string) {
  return { title: t('errors.conflict.title'), message };
}

export function notifyLayoutSaveResult(
  result: LayoutSaveResult,
  actions: LayoutSaveFeedbackActions
): void {
  switch (result.kind) {
    case LAYOUT_SAVE_RESULTS.ok:
      actions.clearHistory();
      actions.showSuccessToast(t('bed.placement.save_success'));
      return;
    case LAYOUT_SAVE_RESULTS.noop:
      return;
    case LAYOUT_SAVE_RESULTS.spatialConflict:
      actions.showErrorToast(
        conflictToast(spatialConflictMessage(result.conflict))
      );
      return;
    case LAYOUT_SAVE_RESULTS.differentOwner:
      actions.showErrorToast(
        conflictToast(t('bed.placement.save_failure.different_owner'))
      );
      return;
    case LAYOUT_SAVE_RESULTS.generalConflict:
      actions.showErrorToast(
        conflictToast(t('bed.placement.save_failure.general_conflict'))
      );
      return;
    case LAYOUT_SAVE_RESULTS.concurrentModification:
      actions.showErrorToast(
        conflictToast(t('bed.placement.save_failure.concurrent_modification'))
      );
      return;
    case LAYOUT_SAVE_RESULTS.preconditionFailed:
      actions.showErrorToast(
        conflictToast(t('bed.placement.save_failure.precondition_failed'))
      );
      return;
    case LAYOUT_SAVE_RESULTS.payloadTooLarge:
      actions.showErrorToast(
        null,
        t('bed.placement.save_failure.payload_too_large')
      );
      return;
    case LAYOUT_SAVE_RESULTS.removalReasonRejected:
      actions.showErrorToast(
        null,
        t('bed.placement.save_failure.removal_reason_rejected')
      );
      return;
    case LAYOUT_SAVE_RESULTS.cropDataRejected:
      actions.showErrorToast(
        null,
        t(`cropDetails.rejected.${result.field}`, { name: result.cropName })
      );
      return;
    case LAYOUT_SAVE_RESULTS.seedLotRejected:
      return;
    case LAYOUT_SAVE_RESULTS.error:
      actions.showErrorToast(null, t('bed.placement.save_error'));
      return;
    default: {
      const unhandled: never = result;
      return unhandled;
    }
  }
}
