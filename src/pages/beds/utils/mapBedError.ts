import { ApiError } from '../../../shared/errors/ApiError';
import {
  parseSpatialConflict,
  SPATIAL_CONFLICT_CAUSES
} from '../../../shared/errors/spatialConflict';
import type { BedFormErrors, BedFormField } from './validateBedForm';
import type { BedFormShapeKind } from './bedFormShape';

const CONFLICT_STATUS = 409;
const VALIDATION_STATUS = 400;
const PRECONDITION_STATUSES = new Set([412, 428]);

const SERVER_FIELD_KEYS = [
  'name',
  'shape',
  'width',
  'height',
  'depth',
  'locationId'
] as const;

type ServerFieldKey = (typeof SERVER_FIELD_KEYS)[number];

const ROUND_SIZE_KEYS: ReadonlySet<ServerFieldKey> = new Set([
  'width',
  'height'
]);

interface BedChanges {
  readonly changesFootprint: boolean;
  readonly changesLocation: boolean;
}

export interface MapBedErrorOptions extends Partial<BedChanges> {
  readonly shapeKind?: BedFormShapeKind;
}

export interface MappedBedError {
  readonly fieldErrors: BedFormErrors;
  readonly isConflict: boolean;
  readonly isHandled: boolean;
}

export function isPreconditionConflict(error: unknown): boolean {
  return error instanceof ApiError && PRECONDITION_STATUSES.has(error.status);
}

function formFieldFor(
  key: ServerFieldKey,
  shapeKind: BedFormShapeKind
): BedFormField {
  if (key === 'shape') return 'shapeKind';
  if (shapeKind === 'circle' && ROUND_SIZE_KEYS.has(key)) return 'diameter';
  return key;
}

function pickFieldErrors(
  errors: Record<string, string>,
  shapeKind: BedFormShapeKind
): BedFormErrors {
  return SERVER_FIELD_KEYS.reduce<BedFormErrors>((acc, key) => {
    const message = errors[key];
    const field = formFieldFor(key, shapeKind);
    return message && !acc[field] ? { ...acc, [field]: message } : acc;
  }, {});
}

function isConcurrentModification(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === CONFLICT_STATUS &&
    parseSpatialConflict(error.errors).cause ===
      SPATIAL_CONFLICT_CAUSES.concurrentModification
  );
}

function relocationFieldErrors(
  conflictType: string | undefined
): BedFormErrors | null {
  if (conflictType === 'structureBoundary') {
    return { locationId: 'bed.form.errors.location_crosses_greenhouse' };
  }
  if (conflictType === 'bedOverlap') {
    return { locationId: 'bed.form.errors.location_overlaps_bed' };
  }
  return null;
}

function conflictFieldErrors(
  error: ApiError,
  { changesFootprint, changesLocation }: BedChanges
): BedFormErrors | null {
  const conflictType = error.errors?.conflictType;
  if (
    parseSpatialConflict(error.errors).cause ===
    SPATIAL_CONFLICT_CAUSES.differentOwner
  ) {
    return { locationId: 'bed.form.errors.location_different_owner' };
  }
  if (conflictType === 'immovableBedType') {
    return { locationId: 'bed.form.errors.location_immovable_bed' };
  }
  const relocationErrors = changesLocation
    ? relocationFieldErrors(conflictType)
    : null;
  if (relocationErrors) return relocationErrors;
  if (conflictType === 'greenhouseEnvironment') {
    return { environment: 'bed.form.errors.environment_in_greenhouse' };
  }
  if (conflictType === 'structureBoundary') {
    return { shapeKind: 'bed.form.errors.shape_crosses_greenhouse' };
  }
  if (
    parseSpatialConflict(error.errors).cause === SPATIAL_CONFLICT_CAUSES.bounds
  ) {
    return { shapeKind: 'bed.form.errors.crops_outside_shape' };
  }
  if (
    conflictType === 'bedOverlap' ||
    (conflictType === undefined && changesFootprint)
  ) {
    return { shapeKind: 'bed.form.errors.shape_overlaps_bed' };
  }
  return null;
}

const UNHANDLED: MappedBedError = {
  fieldErrors: {},
  isConflict: false,
  isHandled: false
};

export function mapBedError(
  error: unknown,
  {
    changesFootprint = false,
    changesLocation = false,
    shapeKind = 'rectangle'
  }: MapBedErrorOptions = {}
): MappedBedError {
  if (isPreconditionConflict(error) || isConcurrentModification(error)) {
    return { fieldErrors: {}, isConflict: true, isHandled: true };
  }
  if (error instanceof ApiError && error.status === CONFLICT_STATUS) {
    const fieldErrors = conflictFieldErrors(error, {
      changesFootprint,
      changesLocation
    });
    return fieldErrors
      ? { fieldErrors, isConflict: false, isHandled: true }
      : UNHANDLED;
  }
  if (
    error instanceof ApiError &&
    error.status === VALIDATION_STATUS &&
    error.errors
  ) {
    const fieldErrors = pickFieldErrors(error.errors, shapeKind);
    return {
      fieldErrors,
      isConflict: false,
      isHandled: Object.keys(fieldErrors).length > 0
    };
  }
  return UNHANDLED;
}
