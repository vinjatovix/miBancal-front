import { ApiError } from '../../../shared/errors/ApiError';
import { parseSpatialConflict } from '../../../shared/errors/spatialConflict';
import type {
  BedFormErrors,
  BedFormField,
  BedFormShapeKind
} from './validateBedForm';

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

export interface MapBedErrorOptions {
  readonly changesFootprint?: boolean;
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

function conflictFieldErrors(
  error: ApiError,
  changesFootprint: boolean
): BedFormErrors {
  const conflictType = error.errors?.conflictType;
  if (parseSpatialConflict(error.errors).cause === 'bounds') {
    return { shapeKind: 'bed.form.errors.crops_outside_shape' };
  }
  if (conflictType !== undefined || changesFootprint) {
    return { shapeKind: 'bed.form.errors.shape_overlaps_bed' };
  }
  return { name: 'bed.form.errors.name_duplicate' };
}

export function mapBedError(
  error: unknown,
  { changesFootprint = false, shapeKind = 'rectangle' }: MapBedErrorOptions = {}
): MappedBedError {
  if (isPreconditionConflict(error)) {
    return { fieldErrors: {}, isConflict: true, isHandled: true };
  }
  if (error instanceof ApiError && error.status === CONFLICT_STATUS) {
    return {
      fieldErrors: conflictFieldErrors(error, changesFootprint),
      isConflict: false,
      isHandled: true
    };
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
  return { fieldErrors: {}, isConflict: false, isHandled: false };
}
