import type { I18nKey } from '../../../../i18n/core/types';
import {
  classifyLocationSharingFailure,
  LOCATION_SHARING_FAILURES
} from '../../../../shared/errors/locationSharingFailure';

export function deletionRefusalKey(error: unknown): I18nKey | null {
  const failure = classifyLocationSharingFailure(error);
  if (failure === LOCATION_SHARING_FAILURES.ownerOnly) {
    return 'location.delete.owner_only';
  }
  return failure === LOCATION_SHARING_FAILURES.concurrentModification
    ? 'location.delete.concurrent'
    : null;
}
