import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import '../../../i18n/messages/locationSharing';
import {
  classifyLocationSharingFailure,
  LOCATION_SHARING_FAILURES,
  type LocationSharingFailure
} from '../../../shared/errors/locationSharingFailure';

type FailureKeys = Readonly<Partial<Record<LocationSharingFailure, I18nKey>>>;

export const INVITATION_FAILURE_KEYS: FailureKeys = {
  [LOCATION_SHARING_FAILURES.gone]: 'locationSharing.failures.invitationGone',
  [LOCATION_SHARING_FAILURES.editorLimitReached]:
    'locationSharing.failures.acceptLimitReached'
};

export const SENDING_FAILURE_KEYS: FailureKeys = {
  [LOCATION_SHARING_FAILURES.refusedEmail]:
    'locationSharing.failures.refusedEmail',
  [LOCATION_SHARING_FAILURES.tooManyRequests]:
    'locationSharing.failures.inviteLimitReached'
};

export const PEOPLE_FAILURE_KEYS: FailureKeys = {
  [LOCATION_SHARING_FAILURES.gone]: 'locationSharing.failures.personGone'
};

const DEFAULT_KEYS: Readonly<Record<LocationSharingFailure, I18nKey>> = {
  alreadyEditor: 'locationSharing.failures.alreadyEditor',
  editorLimitReached: 'locationSharing.failures.editorLimitReached',
  concurrentModification: 'locationSharing.failures.concurrentModification',
  refusedEmail: 'locationSharing.failures.unknown',
  ownerOnly: 'locationSharing.failures.ownerOnly',
  gone: 'locationSharing.failures.gone',
  tooManyRequests: 'locationSharing.failures.tooManyRequests',
  unknown: 'locationSharing.failures.unknown'
};

export function sharingFailureMessage(
  error: unknown,
  keys: FailureKeys = {}
): string {
  const failure = classifyLocationSharingFailure(error);
  return t(keys[failure] ?? DEFAULT_KEYS[failure]);
}
