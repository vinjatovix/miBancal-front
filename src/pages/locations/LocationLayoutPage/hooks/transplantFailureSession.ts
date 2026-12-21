import type { TransplantFailure } from './transplantFailure';
import { initialPlacement } from './transplantPlacementState';
import type {
  TransplantFailureMark,
  TransplantPhase,
  TransplantSession
} from './transplantSession';

function markOf(failure: TransplantFailure): TransplantFailureMark | null {
  const { kind, cropId, collidingCropId } = failure;
  if (!cropId) return null;
  if (kind === 'outOfBounds') return { cropIds: [cropId] };
  if (kind === 'collidesWithExisting') {
    return collidingCropId
      ? { cropIds: [cropId], collidingCropId }
      : { cropIds: [cropId] };
  }
  if (kind === 'collidesInternally') {
    return { cropIds: collidingCropId ? [cropId, collidingCropId] : [cropId] };
  }
  return null;
}

export function sessionAfterFailure(
  session: TransplantSession,
  failure: TransplantFailure
): TransplantSession {
  const failed = { ...session, failure, failureMark: markOf(failure) };
  if (failure.kind === 'invalidDay') return { ...failed, dayError: 'server' };
  if (failure.kind !== 'destinationGone') return failed;
  return {
    ...failed,
    destination: null,
    placement: initialPlacement(session.plan.items),
    returnPhase: 'choosing'
  };
}

export function phaseAfterFailure(
  failure: TransplantFailure,
  returnPhase: TransplantSession['returnPhase']
): TransplantPhase {
  return failure.kind === 'destinationGone' ? 'choosing' : returnPhase;
}
