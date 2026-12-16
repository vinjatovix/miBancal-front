export type LayoutConflictCause =
  | 'bedOverlap'
  | 'greenhouseOverlap'
  | 'structureBoundary'
  | 'greenhouseEnvironment'
  | 'concurrentModification'
  | 'general';

export interface LayoutConflict {
  readonly cause: LayoutConflictCause;
  readonly bedId?: string;
  readonly otherBedId?: string;
  readonly greenhouseId?: string;
  readonly otherGreenhouseId?: string;
}

const KNOWN_CAUSES: readonly LayoutConflictCause[] = [
  'bedOverlap',
  'greenhouseOverlap',
  'structureBoundary',
  'greenhouseEnvironment',
  'concurrentModification'
];

const ID_KEYS = [
  'bedId',
  'otherBedId',
  'greenhouseId',
  'otherGreenhouseId'
] as const;

function parseCause(value: string | undefined): LayoutConflictCause {
  return KNOWN_CAUSES.find((cause) => cause === value) ?? 'general';
}

export function parseLayoutConflict(
  errors: Readonly<Record<string, string>> | undefined
): LayoutConflict {
  const ids = ID_KEYS.flatMap((key) =>
    errors?.[key] ? [[key, errors[key]] as const] : []
  );
  return {
    cause: parseCause(errors?.conflictType),
    ...Object.fromEntries(ids)
  };
}
