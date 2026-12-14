import type { DuplicationSource } from '../../../src/pages/locations/LocationLayoutPage/hooks/bedDuplicationRun';
import type { BedPlacement } from '../../../src/shared/utils/bedShape/bedShapeTypes';
import type { Bed } from '../../../src/types/Bed/Bed';
import type {
  BedCopyConflictErrorDetail,
  BedCopyItem,
  CopyBedRequest
} from '../../../src/types/Bed/BedCopy';
import { buildLayoutCrop } from '../locations/buildLocationLayout';
import { buildBed } from './buildBed';
import {
  buildCircleShape,
  buildRectangleShape,
  buildUnknownShape
} from './buildBedShape';

export const DUPLICATION_LOCATION_ID = '11111111-1111-4111-8111-111111111111';
export const DUPLICATION_SOURCE_ID = '22222222-2222-4222-8222-222222222221';

export type PlacedObstacle = BedPlacement & { readonly id: string };

export function buildDuplicationSource(
  overrides: Partial<DuplicationSource> = {}
): DuplicationSource {
  return {
    id: DUPLICATION_SOURCE_ID,
    name: 'Maceta',
    width: 100,
    height: 100,
    shape: buildRectangleShape(),
    position: { x: 500, y: 500 },
    rotation: 0,
    ...overrides
  };
}

export function buildPlacedObstacle(
  overrides: Partial<PlacedObstacle> = {}
): PlacedObstacle {
  return {
    id: '33333333-3333-4333-8333-333333333331',
    width: 100,
    height: 100,
    shape: buildRectangleShape(),
    position: { x: 0, y: 0 },
    rotation: 0,
    ...overrides
  };
}

export function buildCircularObstacle(
  overrides: Partial<PlacedObstacle> = {}
): PlacedObstacle {
  return buildPlacedObstacle({
    shape: buildCircleShape(),
    width: 100,
    height: 100,
    ...overrides
  });
}

export function buildUnknownShapeObstacle(
  overrides: Partial<PlacedObstacle> = {}
): PlacedObstacle {
  return buildPlacedObstacle({ shape: buildUnknownShape(), ...overrides });
}

export function copyIdAt(index: number): string {
  return `44444444-4444-4444-8444-${String(index + 1).padStart(12, '0')}`;
}

export function buildCopyItems(count: number): readonly BedCopyItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: copyIdAt(index),
    position: { x: 700 + index * 110, y: 500 }
  }));
}

export function buildCopyBedRequest(
  overrides: Partial<CopyBedRequest> = {}
): CopyBedRequest {
  return {
    includeCrops: false,
    copies: buildCopyItems(1),
    ...overrides
  };
}

export function buildCopiedBeds(ids: readonly string[]): readonly Bed[] {
  return ids.map((id, index) =>
    buildBed({
      id,
      name: `Maceta ${index + 2}`,
      position: { x: 700 + index * 110, y: 500 },
      plantInstances: [
        `55555555-5555-4555-8555-${String(index + 1).padStart(12, '0')}`
      ]
    })
  );
}

export const BED_COPY_CONFLICT_ERRORS = {
  bedOverlap: {
    conflictType: 'bedOverlap',
    bedId: '33333333-3333-4333-8333-333333333331',
    copyIndex: '0'
  },
  concurrentModification: {
    conflictType: 'concurrentModification',
    bedId: DUPLICATION_SOURCE_ID
  },
  copyIdInUse: { bedId: copyIdAt(0) }
} as const satisfies Record<string, BedCopyConflictErrorDetail>;

export interface BedCopyConflictBody {
  readonly message: string;
  readonly errors?: BedCopyConflictErrorDetail;
}

export function buildBedCopyConflictBody(
  errors?: BedCopyConflictErrorDetail
): BedCopyConflictBody {
  return {
    message: 'Bed copy conflict',
    ...(errors ? { errors } : {})
  };
}

export { buildLayoutCrop };
