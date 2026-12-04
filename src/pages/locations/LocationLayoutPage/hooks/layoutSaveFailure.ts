import { ApiError } from '../../../../shared/errors/ApiError';
import { BatchRequestError } from '../../../../shared/errors/BatchRequestError';
import { PreconditionFailedError } from '../../../../shared/errors/PreconditionFailedError';
import {
  parseSpatialConflict,
  type SpatialConflict
} from '../../../../shared/errors/spatialConflict';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';

export interface SaveConflictMark {
  readonly cropId: string;
  readonly position: Coordinates;
  readonly growthStatus: CropPlacementItem['growthStatus'];
  readonly collidingCropId?: string;
}

export type LayoutSaveResult =
  | { readonly kind: 'ok' }
  | { readonly kind: 'noop' }
  | {
      readonly kind: 'spatialConflict';
      readonly conflict: SpatialConflict;
      readonly mark: SaveConflictMark | null;
    }
  | { readonly kind: 'concurrentModification' }
  | { readonly kind: 'preconditionFailed' }
  | { readonly kind: 'payloadTooLarge' }
  | { readonly kind: 'generalConflict' }
  | { readonly kind: 'error' };

export type LayoutSaveFailure = Exclude<
  LayoutSaveResult,
  { readonly kind: 'ok' | 'noop' }
>;

type CropsByBed = ReadonlyMap<string, readonly CropPlacementItem[]>;

const PAYLOAD_TOO_LARGE_STATUS = 413;
const CONFLICT_STATUS = 409;

function unwrap(error: unknown): {
  readonly cause: unknown;
  readonly itemIds: readonly string[];
} {
  return error instanceof BatchRequestError
    ? { cause: error.cause, itemIds: error.itemIds }
    : { cause: error, itemIds: [] };
}

export function findCrop(
  cropsByBed: CropsByBed,
  cropId: string
): CropPlacementItem | undefined {
  for (const crops of cropsByBed.values()) {
    const crop = crops.find((candidate) => candidate.id === cropId);
    if (crop) return crop;
  }
  return undefined;
}

function itemIdAt(
  itemIds: readonly string[],
  index: number | undefined
): string | undefined {
  return index === undefined ? undefined : itemIds[index];
}

function collidingCropId(
  conflict: SpatialConflict,
  itemIds: readonly string[]
): string | undefined {
  if (conflict.cause === 'internal') {
    return itemIdAt(itemIds, conflict.collidingWithIndex);
  }
  return conflict.cause === 'existing'
    ? conflict.collidingWithCropId
    : undefined;
}

function buildMark(
  conflict: SpatialConflict,
  itemIds: readonly string[],
  cropsByBed: CropsByBed
): SaveConflictMark | null {
  const cropId = itemIdAt(itemIds, conflict.itemIndex);
  const crop = cropId === undefined ? undefined : findCrop(cropsByBed, cropId);
  if (!crop) return null;
  const colliding = collidingCropId(conflict, itemIds);
  return {
    cropId: crop.id,
    position: crop.position,
    growthStatus: crop.growthStatus,
    ...(colliding === undefined ? {} : { collidingCropId: colliding })
  };
}

function classifyConflict(
  apiError: ApiError,
  itemIds: readonly string[],
  cropsByBed: CropsByBed
): LayoutSaveFailure {
  const conflict = parseSpatialConflict(apiError.errors);
  if (conflict.cause === 'concurrentModification') {
    return { kind: 'concurrentModification' };
  }
  if (conflict.cause === 'general') {
    return { kind: 'generalConflict' };
  }
  return {
    kind: 'spatialConflict',
    conflict,
    mark: buildMark(conflict, itemIds, cropsByBed)
  };
}

export function classifyLayoutSaveError(
  error: unknown,
  effectiveCropsByBed: CropsByBed
): LayoutSaveFailure {
  const { cause, itemIds } = unwrap(error);
  if (cause instanceof PreconditionFailedError) {
    return { kind: 'preconditionFailed' };
  }
  if (!(cause instanceof ApiError)) return { kind: 'error' };
  if (cause.status === PAYLOAD_TOO_LARGE_STATUS) {
    return { kind: 'payloadTooLarge' };
  }
  if (cause.status === CONFLICT_STATUS) {
    return classifyConflict(cause, itemIds, effectiveCropsByBed);
  }
  return { kind: 'error' };
}
