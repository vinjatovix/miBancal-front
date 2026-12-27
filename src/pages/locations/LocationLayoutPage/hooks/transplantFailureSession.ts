import {
  TRANSPLANT_FAILURES,
  type TransplantFailure
} from './transplantFailure';
import { TRANSPLANT_DAY_ERRORS } from './transplantPlacementState';
import {
  TRANSPLANT_PHASES,
  withoutDestination,
  type TransplantFailureMark,
  type TransplantOriginPhase,
  type TransplantSession
} from './transplantSession';

function markOf(failure: TransplantFailure): TransplantFailureMark | null {
  const { kind, cropId, collidingCropId } = failure;
  if (!cropId) return null;
  if (kind === TRANSPLANT_FAILURES.outOfBounds) return { cropIds: [cropId] };
  if (kind === TRANSPLANT_FAILURES.collidesWithExisting) {
    return collidingCropId
      ? { cropIds: [cropId], collidingCropId }
      : { cropIds: [cropId] };
  }
  if (kind === TRANSPLANT_FAILURES.collidesInternally) {
    return { cropIds: collidingCropId ? [cropId, collidingCropId] : [cropId] };
  }
  return null;
}

export function sessionAfterFailure(
  session: TransplantSession,
  failure: TransplantFailure
): TransplantSession {
  const failed = { ...session, failure, failureMark: markOf(failure) };
  if (failure.kind === TRANSPLANT_FAILURES.invalidDay) {
    return { ...failed, dayError: TRANSPLANT_DAY_ERRORS.server };
  }
  return failure.kind === TRANSPLANT_FAILURES.destinationGone
    ? withoutDestination(failed)
    : failed;
}

export function phaseAfterFailure(
  failure: TransplantFailure,
  from: TransplantOriginPhase
): TransplantOriginPhase {
  return failure.kind === TRANSPLANT_FAILURES.destinationGone
    ? TRANSPLANT_PHASES.choosing
    : from;
}
