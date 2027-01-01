import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import '../../../../i18n/messages/cropDetails';
import '../../../../i18n/messages/layoutSaving';
import {
  SPATIAL_CONFLICT_CAUSES,
  type SpatialConflict
} from '../../../../shared/errors/spatialConflict';
import { formatDecimal } from '../../../../shared/utils/formatDecimal';
import {
  LAYOUT_SAVE_RESULTS,
  type LayoutSaveFailure,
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

interface FailureNotice {
  readonly title?: string;
  readonly message: string;
}

function conflictNotice(key: I18nKey): FailureNotice {
  return { title: t('errors.conflict.title'), message: t(key) };
}

function failureNotice(result: LayoutSaveFailure): FailureNotice | null {
  switch (result.kind) {
    case LAYOUT_SAVE_RESULTS.spatialConflict:
      return {
        title: t('errors.conflict.title'),
        message: spatialConflictMessage(result.conflict)
      };
    case LAYOUT_SAVE_RESULTS.differentOwner:
      return conflictNotice('bed.placement.save_failure.different_owner');
    case LAYOUT_SAVE_RESULTS.generalConflict:
      return conflictNotice('bed.placement.save_failure.general_conflict');
    case LAYOUT_SAVE_RESULTS.concurrentModification:
      return conflictNotice(
        'bed.placement.save_failure.concurrent_modification'
      );
    case LAYOUT_SAVE_RESULTS.preconditionFailed:
      return conflictNotice('bed.placement.save_failure.precondition_failed');
    case LAYOUT_SAVE_RESULTS.payloadTooLarge:
      return { message: t('bed.placement.save_failure.payload_too_large') };
    case LAYOUT_SAVE_RESULTS.removalReasonRejected:
      return {
        message: t('bed.placement.save_failure.removal_reason_rejected')
      };
    case LAYOUT_SAVE_RESULTS.cropDataRejected:
      return {
        message: t(`cropDetails.rejected.${result.field}`, {
          name: result.cropName
        })
      };
    case LAYOUT_SAVE_RESULTS.seedLotRejected:
      return null;
    case LAYOUT_SAVE_RESULTS.offline:
      return {
        title: t('errors.offline.title'),
        message: t('errors.offline.message')
      };
    case LAYOUT_SAVE_RESULTS.error:
      return { message: t('bed.placement.save_error') };
    default: {
      const unhandled: never = result;
      return unhandled;
    }
  }
}

function partlySavedTitle(remainingCount: number): string {
  return remainingCount === 1
    ? t('layoutSaving.partly_saved_one')
    : t('layoutSaving.partly_saved', { count: String(remainingCount) });
}

function showFailure(
  notice: FailureNotice | null,
  remainingCount: number | undefined,
  { showErrorToast }: LayoutSaveFeedbackActions
): void {
  if (remainingCount !== undefined) {
    showErrorToast({
      title: partlySavedTitle(remainingCount),
      message: notice?.message ?? ''
    });
    return;
  }
  if (notice?.title) showErrorToast(notice);
  else if (notice) showErrorToast(null, notice.message);
}

export function notifyLayoutSaveResult(
  result: LayoutSaveResult,
  actions: LayoutSaveFeedbackActions
): void {
  switch (result.kind) {
    case LAYOUT_SAVE_RESULTS.ok:
      actions.clearHistory();
      if (!result.isPlanOutdated)
        actions.showSuccessToast(t('bed.placement.save_success'));
      return;
    case LAYOUT_SAVE_RESULTS.noop:
      return;
    case LAYOUT_SAVE_RESULTS.changedElsewhere:
      actions.showErrorToast(
        conflictNotice('layoutSaving.plants_changed_elsewhere')
      );
      return;
    default:
      showFailure(failureNotice(result), result.remainingCount, actions);
  }
}
