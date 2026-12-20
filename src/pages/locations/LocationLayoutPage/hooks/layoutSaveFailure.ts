import { ApiError } from '../../../../shared/errors/ApiError';
import { BatchRequestError } from '../../../../shared/errors/BatchRequestError';
import { PreconditionFailedError } from '../../../../shared/errors/PreconditionFailedError';
import {
  parseSpatialConflict,
  type SpatialConflict
} from '../../../../shared/errors/spatialConflict';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { CropRemovalItem } from './layoutPlantingDraftRemovals';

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
  | {
      readonly kind: 'seedLotRejected';
      readonly rejectedLotIds: readonly string[];
    }
  | { readonly kind: 'removalReasonRejected' }
  | { readonly kind: 'error' };

export type LayoutSaveFailure = Exclude<
  LayoutSaveResult,
  { readonly kind: 'ok' | 'noop' }
>;

type CropsByBed = ReadonlyMap<string, readonly CropPlacementItem[]>;
type RemovalsByBed = ReadonlyMap<string, readonly CropRemovalItem[]>;

const PAYLOAD_TOO_LARGE_STATUS = 413;
const CONFLICT_STATUS = 409;
const BAD_REQUEST_STATUS = 400;
const SEED_LOT_REJECTED_KEY = /^items\.(\d+)\.seedLotId$/;
const REMOVAL_REASON_REJECTED_KEY = /^items\.(\d+)\.reason$/;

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

function rejectedItemIds(
  errors: Record<string, string> | undefined,
  itemIds: readonly string[],
  rejectedKey: RegExp
): readonly string[] {
  return Object.keys(errors ?? {}).flatMap((key) => {
    const match = rejectedKey.exec(key);
    const itemId = match ? itemIdAt(itemIds, Number(match[1])) : undefined;
    return itemId === undefined ? [] : [itemId];
  });
}

function extractRejectedLotIds(
  errors: Record<string, string> | undefined,
  itemIds: readonly string[],
  cropsByBed: CropsByBed
): readonly string[] {
  const rejected = new Set<string>();
  for (const id of rejectedItemIds(errors, itemIds, SEED_LOT_REJECTED_KEY)) {
    const crop = findCrop(cropsByBed, id);
    if (crop?.seedLotId) rejected.add(crop.seedLotId);
  }
  return Array.from(rejected);
}

function notGerminatedIds(removalsByBed: RemovalsByBed): ReadonlySet<string> {
  return new Set(
    [...removalsByBed.values()]
      .flat()
      .filter(({ removal }) => removal.reason === 'not_germinated')
      .map(({ id }) => id)
  );
}

function isNotGerminatedRejected(
  errors: Record<string, string> | undefined,
  itemIds: readonly string[],
  removalsByBed: RemovalsByBed
): boolean {
  const notGerminated = notGerminatedIds(removalsByBed);
  return rejectedItemIds(errors, itemIds, REMOVAL_REASON_REJECTED_KEY).some(
    (id) => notGerminated.has(id)
  );
}

function classifyBadRequest(
  apiError: ApiError,
  itemIds: readonly string[],
  cropsByBed: CropsByBed,
  removalsByBed: RemovalsByBed
): LayoutSaveFailure {
  const rejectedLotIds = extractRejectedLotIds(
    apiError.errors,
    itemIds,
    cropsByBed
  );
  if (rejectedLotIds.length > 0) {
    return { kind: 'seedLotRejected', rejectedLotIds };
  }
  return isNotGerminatedRejected(apiError.errors, itemIds, removalsByBed)
    ? { kind: 'removalReasonRejected' }
    : { kind: 'error' };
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
  effectiveCropsByBed: CropsByBed,
  removalsByBed: RemovalsByBed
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
  if (cause.status === BAD_REQUEST_STATUS) {
    return classifyBadRequest(
      cause,
      itemIds,
      effectiveCropsByBed,
      removalsByBed
    );
  }
  return { kind: 'error' };
}
