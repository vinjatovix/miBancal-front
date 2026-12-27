import type { SpatialConflictErrorDetail } from '../../types/PlantInstance/PlantInstance';

export const SPATIAL_CONFLICT_CAUSES = {
  bounds: 'bounds',
  internal: 'internal',
  existing: 'existing',
  concurrentModification: 'concurrentModification',
  differentOwner: 'differentOwner',
  general: 'general'
} as const;

export type SpatialConflictCause =
  (typeof SPATIAL_CONFLICT_CAUSES)[keyof typeof SPATIAL_CONFLICT_CAUSES];

export interface BedBoundsCm {
  readonly width: number;
  readonly height: number;
}

export interface SpatialConflict {
  readonly cause: SpatialConflictCause;
  readonly itemIndex?: number;
  readonly collidingWithIndex?: number;
  readonly collidingWithCropId?: string;
  readonly cropId?: string;
  readonly bedId?: string;
  readonly samePosition: boolean;
  readonly distanceCm?: number;
  readonly minRequiredCm?: number;
  readonly bedBoundsCm?: BedBoundsCm;
}

const KNOWN_CAUSES: readonly SpatialConflictCause[] = [
  SPATIAL_CONFLICT_CAUSES.bounds,
  SPATIAL_CONFLICT_CAUSES.internal,
  SPATIAL_CONFLICT_CAUSES.existing,
  SPATIAL_CONFLICT_CAUSES.concurrentModification,
  SPATIAL_CONFLICT_CAUSES.differentOwner
];

const INDEX_PATTERN = /^\d+$/;
const CENTIMETRES_PATTERN = /^(\d+(?:\.\d+)?)cm$/;
const BED_BOUNDS_PATTERN = /^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/;
const SAME_POSITION_RULE = 'onePerPosition';

function parseCause(value: string | undefined): SpatialConflictCause {
  return (
    KNOWN_CAUSES.find((cause) => cause === value) ??
    SPATIAL_CONFLICT_CAUSES.general
  );
}

function parseIndex(value: string | undefined): number | undefined {
  return value !== undefined && INDEX_PATTERN.test(value)
    ? Number(value)
    : undefined;
}

function parseCentimetres(value: string | undefined): number | undefined {
  const match = value === undefined ? null : CENTIMETRES_PATTERN.exec(value);
  return match ? Number(match[1]) : undefined;
}

function parseBedBounds(value: string | undefined): BedBoundsCm | undefined {
  const match = value === undefined ? null : BED_BOUNDS_PATTERN.exec(value);
  return match
    ? { width: Number(match[1]), height: Number(match[2]) }
    : undefined;
}

function parseText(value: string | undefined): string | undefined {
  return value || undefined;
}

export function parseSpatialConflict(
  errors?: SpatialConflictErrorDetail
): SpatialConflict {
  return {
    cause: parseCause(errors?.conflictType),
    itemIndex: parseIndex(errors?.itemIndex),
    collidingWithIndex: parseIndex(errors?.collidingWithIndex),
    collidingWithCropId: parseText(errors?.collidingWithCropId),
    cropId: parseText(errors?.cropId),
    bedId: parseText(errors?.bedId),
    samePosition: errors?.rule === SAME_POSITION_RULE,
    distanceCm: parseCentimetres(errors?.distance),
    minRequiredCm: parseCentimetres(errors?.minRequired),
    bedBoundsCm: parseBedBounds(errors?.bedBounds)
  };
}
