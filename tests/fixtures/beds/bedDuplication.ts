import type { DuplicationSource } from '../../../src/pages/locations/LocationLayoutPage/hooks/bedDuplicationRun';
import type { BedPlacement } from '../../../src/shared/utils/bedShape/bedShapeTypes';
import { buildLayoutCrop } from '../locations/buildLocationLayout';
import {
  buildCircleShape,
  buildRectangleShape,
  buildUnknownShape
} from './buildBedShape';

export const DUPLICATION_LOCATION_ID = '11111111-1111-4111-8111-111111111111';

export type PlacedObstacle = BedPlacement & { readonly id: string };

export function buildDuplicationSource(
  overrides: Partial<DuplicationSource> = {}
): DuplicationSource {
  return {
    id: '22222222-2222-4222-8222-222222222221',
    name: 'Maceta',
    width: 100,
    height: 100,
    depth: 30,
    shape: buildRectangleShape(),
    bedType: 'raised_bed',
    environment: 'outdoor',
    position: { x: 500, y: 500 },
    rotation: 0,
    locationId: DUPLICATION_LOCATION_ID,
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

export { buildLayoutCrop };
