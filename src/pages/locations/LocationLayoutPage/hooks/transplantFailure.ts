import { ApiError } from '../../../../shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../shared/errors/PreconditionFailedError';
import {
  parseSpatialConflict,
  type SpatialConflict,
  type SpatialConflictCause
} from '../../../../shared/errors/spatialConflict';
import type { TransplantPlantInstancesRequest } from '../../../../types/PlantInstance/PlantInstance';

export type TransplantFailureKind =
  | 'outOfBounds'
  | 'collidesWithExisting'
  | 'collidesInternally'
  | 'bedChanged'
  | 'notLiving'
  | 'cropChanged'
  | 'invalidDay'
  | 'destinationGone'
  | 'validation'
  | 'tooMany'
  | 'error';

export interface TransplantFailure {
  readonly kind: TransplantFailureKind;
  readonly cropId?: string;
  readonly collidingCropId?: string;
  readonly fields?: readonly string[];
}

const CONFLICT_KINDS: Readonly<
  Record<SpatialConflictCause, TransplantFailureKind>
> = {
  bounds: 'outOfBounds',
  existing: 'collidesWithExisting',
  internal: 'collidesInternally',
  concurrentModification: 'bedChanged',
  general: 'notLiving'
};

const STATUS_KINDS: Readonly<Record<number, TransplantFailureKind>> = {
  404: 'destinationGone',
  412: 'cropChanged',
  413: 'tooMany'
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
  if (conflict.cause === 'existing') return conflict.collidingWithCropId;
  if (conflict.cause === 'internal') {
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
  if (fields.includes(DAY_FIELD)) return { kind: 'invalidDay' };
  if (fields.some((field) => DESTINATION_FIELD.test(field))) {
    return { kind: 'destinationGone' };
  }
  return { kind: 'validation', fields };
}

export function classifyTransplantFailure(
  error: unknown,
  request: TransplantPlantInstancesRequest
): TransplantFailure {
  if (error instanceof PreconditionFailedError) return { kind: 'cropChanged' };
  if (!(error instanceof ApiError)) return { kind: 'error' };
  if (error.status === CONFLICT_STATUS) return classifyConflict(error, request);
  if (error.status === BAD_REQUEST_STATUS) return classifyBadRequest(error);
  return { kind: STATUS_KINDS[error.status] ?? 'error' };
}
