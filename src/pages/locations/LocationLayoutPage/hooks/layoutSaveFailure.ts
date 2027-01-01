import { ApiError } from '../../../../shared/errors/ApiError';
import { BatchRequestError } from '../../../../shared/errors/BatchRequestError';
import { NetworkError } from '../../../../shared/errors/NetworkError';
import { PreconditionFailedError } from '../../../../shared/errors/PreconditionFailedError';
import {
  parseSpatialConflict,
  SPATIAL_CONFLICT_CAUSES,
  type SpatialConflict
} from '../../../../shared/errors/spatialConflict';
import {
  CROP_END_REASONS,
  type Coordinates
} from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { CropRemovalItem } from './layoutPlantingDraftRemovals';
import {
  findRejectedCropData,
  itemIdAt,
  rejectedItemIds,
  type FindCropName,
  type RejectedField
} from './rejectedCropData';

export interface SaveConflictMark {
  readonly cropId: string;
  readonly position: Coordinates;
  readonly growthStatus: CropPlacementItem['growthStatus'];
  readonly collidingCropId?: string;
}

export const LAYOUT_SAVE_RESULTS = {
  ok: 'ok',
  noop: 'noop',
  changedElsewhere: 'changedElsewhere',
  spatialConflict: 'spatialConflict',
  concurrentModification: 'concurrentModification',
  preconditionFailed: 'preconditionFailed',
  payloadTooLarge: 'payloadTooLarge',
  differentOwner: 'differentOwner',
  generalConflict: 'generalConflict',
  seedLotRejected: 'seedLotRejected',
  removalReasonRejected: 'removalReasonRejected',
  cropDataRejected: 'cropDataRejected',
  offline: 'offline',
  error: 'error'
} as const;

type LayoutSaveOutcome =
  | {
      readonly kind: typeof LAYOUT_SAVE_RESULTS.ok;
      readonly isPlanOutdated?: true;
    }
  | { readonly kind: typeof LAYOUT_SAVE_RESULTS.noop }
  | { readonly kind: typeof LAYOUT_SAVE_RESULTS.changedElsewhere }
  | {
      readonly kind: typeof LAYOUT_SAVE_RESULTS.spatialConflict;
      readonly conflict: SpatialConflict;
      readonly mark: SaveConflictMark | null;
    }
  | { readonly kind: typeof LAYOUT_SAVE_RESULTS.concurrentModification }
  | { readonly kind: typeof LAYOUT_SAVE_RESULTS.preconditionFailed }
  | { readonly kind: typeof LAYOUT_SAVE_RESULTS.payloadTooLarge }
  | { readonly kind: typeof LAYOUT_SAVE_RESULTS.differentOwner }
  | { readonly kind: typeof LAYOUT_SAVE_RESULTS.generalConflict }
  | {
      readonly kind: typeof LAYOUT_SAVE_RESULTS.seedLotRejected;
      readonly rejectedLotIds: readonly string[];
    }
  | { readonly kind: typeof LAYOUT_SAVE_RESULTS.removalReasonRejected }
  | {
      readonly kind: typeof LAYOUT_SAVE_RESULTS.cropDataRejected;
      readonly cropName: string;
      readonly field: RejectedField;
    }
  | { readonly kind: typeof LAYOUT_SAVE_RESULTS.offline }
  | { readonly kind: typeof LAYOUT_SAVE_RESULTS.error };

export type LayoutSaveFailure = Exclude<
  LayoutSaveOutcome,
  {
    readonly kind:
      | typeof LAYOUT_SAVE_RESULTS.ok
      | typeof LAYOUT_SAVE_RESULTS.noop
      | typeof LAYOUT_SAVE_RESULTS.changedElsewhere;
  }
>;

export type LayoutSaveResult =
  | Exclude<LayoutSaveOutcome, LayoutSaveFailure>
  | (LayoutSaveFailure & { readonly remainingCount?: number });

type CropsByBed = ReadonlyMap<string, readonly CropPlacementItem[]>;
type SeedLotsByCrop = ReadonlyMap<string, string>;
type RemovalsByBed = ReadonlyMap<string, readonly CropRemovalItem[]>;

const PAYLOAD_TOO_LARGE_STATUS = 413;
const CONFLICT_STATUS = 409;
const BAD_REQUEST_STATUS = 400;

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

function extractRejectedLotIds(
  errors: Record<string, string> | undefined,
  itemIds: readonly string[],
  cropsByBed: CropsByBed,
  correctedLots: SeedLotsByCrop
): readonly string[] {
  const rejected = new Set<string>();
  for (const id of rejectedItemIds(errors, itemIds, 'seedLotId')) {
    const lotId = correctedLots.get(id) ?? findCrop(cropsByBed, id)?.seedLotId;
    if (lotId) rejected.add(lotId);
  }
  return Array.from(rejected);
}

function notGerminatedIds(removalsByBed: RemovalsByBed): ReadonlySet<string> {
  return new Set(
    [...removalsByBed.values()]
      .flat()
      .filter(
        ({ removal }) => removal.reason === CROP_END_REASONS.notGerminated
      )
      .map(({ id }) => id)
  );
}

function isNotGerminatedRejected(
  errors: Record<string, string> | undefined,
  itemIds: readonly string[],
  removalsByBed: RemovalsByBed
): boolean {
  const notGerminated = notGerminatedIds(removalsByBed);
  return rejectedItemIds(errors, itemIds, 'reason').some((id) =>
    notGerminated.has(id)
  );
}

function classifyBadRequest(
  apiError: ApiError,
  itemIds: readonly string[],
  cropsByBed: CropsByBed,
  removalsByBed: RemovalsByBed,
  findCropName: FindCropName,
  correctedLots: SeedLotsByCrop
): LayoutSaveFailure {
  const rejectedLotIds = extractRejectedLotIds(
    apiError.errors,
    itemIds,
    cropsByBed,
    correctedLots
  );
  if (rejectedLotIds.length > 0) {
    return { kind: LAYOUT_SAVE_RESULTS.seedLotRejected, rejectedLotIds };
  }
  if (isNotGerminatedRejected(apiError.errors, itemIds, removalsByBed)) {
    return { kind: LAYOUT_SAVE_RESULTS.removalReasonRejected };
  }
  const rejected = findRejectedCropData(
    apiError.errors,
    itemIds,
    findCropName,
    (id) => findCrop(cropsByBed, id)?.isNew === true
  );
  return rejected
    ? { kind: LAYOUT_SAVE_RESULTS.cropDataRejected, ...rejected }
    : { kind: LAYOUT_SAVE_RESULTS.error };
}

function collidingCropId(
  conflict: SpatialConflict,
  itemIds: readonly string[]
): string | undefined {
  if (conflict.cause === SPATIAL_CONFLICT_CAUSES.internal) {
    return itemIdAt(itemIds, conflict.collidingWithIndex);
  }
  return conflict.cause === SPATIAL_CONFLICT_CAUSES.existing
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
  if (conflict.cause === SPATIAL_CONFLICT_CAUSES.concurrentModification) {
    return { kind: LAYOUT_SAVE_RESULTS.concurrentModification };
  }
  if (conflict.cause === SPATIAL_CONFLICT_CAUSES.differentOwner) {
    return { kind: LAYOUT_SAVE_RESULTS.differentOwner };
  }
  if (conflict.cause === SPATIAL_CONFLICT_CAUSES.general) {
    return { kind: LAYOUT_SAVE_RESULTS.generalConflict };
  }
  return {
    kind: LAYOUT_SAVE_RESULTS.spatialConflict,
    conflict,
    mark: buildMark(conflict, itemIds, cropsByBed)
  };
}

export function classifyLayoutSaveError(
  error: unknown,
  effectiveCropsByBed: CropsByBed,
  removalsByBed: RemovalsByBed,
  findCropName: FindCropName,
  correctedLots: SeedLotsByCrop = new Map()
): LayoutSaveFailure {
  const { cause, itemIds } = unwrap(error);
  if (cause instanceof PreconditionFailedError) {
    return { kind: LAYOUT_SAVE_RESULTS.preconditionFailed };
  }
  if (cause instanceof NetworkError) {
    return { kind: LAYOUT_SAVE_RESULTS.offline };
  }
  if (!(cause instanceof ApiError)) return { kind: LAYOUT_SAVE_RESULTS.error };
  if (cause.status === PAYLOAD_TOO_LARGE_STATUS) {
    return { kind: LAYOUT_SAVE_RESULTS.payloadTooLarge };
  }
  if (cause.status === CONFLICT_STATUS) {
    return classifyConflict(cause, itemIds, effectiveCropsByBed);
  }
  if (cause.status === BAD_REQUEST_STATUS) {
    return classifyBadRequest(
      cause,
      itemIds,
      effectiveCropsByBed,
      removalsByBed,
      findCropName,
      correctedLots
    );
  }
  return { kind: LAYOUT_SAVE_RESULTS.error };
}
