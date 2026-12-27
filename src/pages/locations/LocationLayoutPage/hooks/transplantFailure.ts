import { ApiError } from '../../../../shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../shared/errors/PreconditionFailedError';
import {
  SPATIAL_CONFLICT_CAUSES,
  parseSpatialConflict,
  type SpatialConflict,
  type SpatialConflictCause
} from '../../../../shared/errors/spatialConflict';
import type { TransplantPlantInstancesRequest } from '../../../../types/PlantInstance/PlantInstance';

export const TRANSPLANT_FAILURES = {
  outOfBounds: 'outOfBounds',
  collidesWithExisting: 'collidesWithExisting',
  collidesInternally: 'collidesInternally',
  bedChanged: 'bedChanged',
  differentOwner: 'differentOwner',
  notLiving: 'notLiving',
  cropChanged: 'cropChanged',
  invalidDay: 'invalidDay',
  destinationGone: 'destinationGone',
  validation: 'validation',
  tooMany: 'tooMany',
  error: 'error'
} as const;

export type TransplantFailureKind =
  (typeof TRANSPLANT_FAILURES)[keyof typeof TRANSPLANT_FAILURES];

export interface TransplantFailure {
  readonly kind: TransplantFailureKind;
  readonly cropId?: string;
  readonly collidingCropId?: string;
  readonly fields?: readonly string[];
}

const CONFLICT_KINDS: Readonly<
  Record<SpatialConflictCause, TransplantFailureKind>
> = {
  bounds: TRANSPLANT_FAILURES.outOfBounds,
  existing: TRANSPLANT_FAILURES.collidesWithExisting,
  internal: TRANSPLANT_FAILURES.collidesInternally,
  concurrentModification: TRANSPLANT_FAILURES.bedChanged,
  differentOwner: TRANSPLANT_FAILURES.differentOwner,
  general: TRANSPLANT_FAILURES.notLiving
};

const STATUS_KINDS: Readonly<Record<number, TransplantFailureKind>> = {
  404: TRANSPLANT_FAILURES.destinationGone,
  412: TRANSPLANT_FAILURES.cropChanged,
  413: TRANSPLANT_FAILURES.tooMany
};

const BAD_REQUEST_STATUS = 400;
const CONFLICT_STATUS = 409;
const DAY_FIELD = 'transplantedAt';
const DESTINATION_FIELD = /^items\.\d+\.bedId$/;

function requestCropId(
  request: TransplantPlantInstancesRequest,
  index: number | undefined
): string | undefined {
  return index === undefined ? undefined : request.items[index]?.id;
}

function collidingCropOf(
  conflict: SpatialConflict,
  request: TransplantPlantInstancesRequest
): string | undefined {
  if (conflict.cause === SPATIAL_CONFLICT_CAUSES.existing)
    return conflict.collidingWithCropId;
  if (conflict.cause === SPATIAL_CONFLICT_CAUSES.internal) {
    return requestCropId(request, conflict.collidingWithIndex);
  }
  return undefined;
}

function classifyConflict(
  error: ApiError,
  request: TransplantPlantInstancesRequest
): TransplantFailure {
  const conflict = parseSpatialConflict(error.errors);
  const cropId = conflict.cropId ?? requestCropId(request, conflict.itemIndex);
  const collidingCropId = collidingCropOf(conflict, request);
  return {
    kind: CONFLICT_KINDS[conflict.cause],
    ...(cropId === undefined ? {} : { cropId }),
    ...(collidingCropId === undefined ? {} : { collidingCropId })
  };
}

function classifyBadRequest(error: ApiError): TransplantFailure {
  const fields = Object.keys(error.errors ?? {});
  if (fields.includes(DAY_FIELD))
    return { kind: TRANSPLANT_FAILURES.invalidDay };
  if (fields.some((field) => DESTINATION_FIELD.test(field))) {
    return { kind: TRANSPLANT_FAILURES.destinationGone };
  }
  return { kind: TRANSPLANT_FAILURES.validation, fields };
}

export function classifyTransplantFailure(
  error: unknown,
  request: TransplantPlantInstancesRequest
): TransplantFailure {
  if (error instanceof PreconditionFailedError)
    return { kind: TRANSPLANT_FAILURES.cropChanged };
  if (!(error instanceof ApiError)) return { kind: TRANSPLANT_FAILURES.error };
  if (error.status === CONFLICT_STATUS) return classifyConflict(error, request);
  if (error.status === BAD_REQUEST_STATUS) return classifyBadRequest(error);
  return { kind: STATUS_KINDS[error.status] ?? TRANSPLANT_FAILURES.error };
}
