import { ApiError } from './ApiError';

export const LOCATION_SHARING_FAILURES = {
  alreadyEditor: 'alreadyEditor',
  editorLimitReached: 'editorLimitReached',
  concurrentModification: 'concurrentModification',
  refusedEmail: 'refusedEmail',
  ownerOnly: 'ownerOnly',
  gone: 'gone',
  tooManyRequests: 'tooManyRequests',
  unknown: 'unknown'
} as const;

export type LocationSharingFailure =
  (typeof LOCATION_SHARING_FAILURES)[keyof typeof LOCATION_SHARING_FAILURES];

const CONFLICT_STATUS = 409;

const CONFLICT_FAILURES: readonly LocationSharingFailure[] = [
  LOCATION_SHARING_FAILURES.alreadyEditor,
  LOCATION_SHARING_FAILURES.editorLimitReached,
  LOCATION_SHARING_FAILURES.concurrentModification
];

const STATUS_FAILURES: Readonly<Record<number, LocationSharingFailure>> = {
  400: LOCATION_SHARING_FAILURES.refusedEmail,
  403: LOCATION_SHARING_FAILURES.ownerOnly,
  404: LOCATION_SHARING_FAILURES.gone,
  429: LOCATION_SHARING_FAILURES.tooManyRequests
};

export function classifyLocationSharingFailure(
  error: unknown
): LocationSharingFailure {
  if (!(error instanceof ApiError)) return LOCATION_SHARING_FAILURES.unknown;
  const failure =
    error.status === CONFLICT_STATUS
      ? CONFLICT_FAILURES.find((cause) => cause === error.errors?.conflictType)
      : STATUS_FAILURES[error.status];
  return failure ?? LOCATION_SHARING_FAILURES.unknown;
}
