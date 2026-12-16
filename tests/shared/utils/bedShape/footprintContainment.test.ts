import { describe, expect, it } from 'vitest';

import { bedFootprint } from '../../../../src/shared/utils/bedShape/bedShapeGeometry';
import {
  COLLISION_EPSILON_CM,
  type BedPlacement
} from '../../../../src/shared/utils/bedShape/bedShapeTypes';
import {
  footprintContains,
  type PolygonFootprint
} from '../../../../src/shared/utils/bedShape/footprintContainment';
import {
  buildCircleShape,
  buildRectangleShape
} from '../../../fixtures/beds/buildBedShape';

function rectangle(
  x: number,
  y: number,
  width: number,
  height: number,
  rotation = 0
): BedPlacement {
  return {
    shape: buildRectangleShape(),
    width,
    height,
    position: { x, y },
    rotation
  };
}

function circle(x: number, y: number, diameter: number): BedPlacement {
  return {
    shape: buildCircleShape(),
    width: diameter,
    height: diameter,
    position: { x, y },
    rotation: 0
  };
}

function wall(placement: BedPlacement): PolygonFootprint {
  return bedFootprint(placement) as PolygonFootprint;
}

const GREENHOUSE = wall(rectangle(0, 0, 600, 300));

function contains(inner: BedPlacement, outer = GREENHOUSE): boolean {
  return footprintContains(outer, bedFootprint(inner));
}

describe('footprintContains', () => {
  it('accepts a rectangle touching the wall from inside', () => {
    expect(contains(rectangle(0, 100, 120, 200))).toBe(true);
  });

  it('rejects a rectangle sticking out by 1 cm', () => {
    expect(contains(rectangle(481, 100, 120, 200))).toBe(false);
  });

  it('accepts a rectangle rotated 30 degrees inside a greenhouse rotated 30 degrees', () => {
    const rotatedGreenhouse = wall(rectangle(100, 100, 600, 300, 30));
    const local = { x: 50, y: 50 };
    const radians = (30 * Math.PI) / 180;
    const origin = {
      x: 100 + local.x * Math.cos(radians) - local.y * Math.sin(radians),
      y: 100 + local.x * Math.sin(radians) + local.y * Math.cos(radians)
    };

    expect(
      contains(rectangle(origin.x, origin.y, 200, 100, 30), rotatedGreenhouse)
    ).toBe(true);
    expect(
      contains(rectangle(origin.x, origin.y, 200, 100, 0), rotatedGreenhouse)
    ).toBe(false);
  });

  it('accepts a circle tangent to the wall from inside', () => {
    expect(contains(circle(0, 0, 300))).toBe(true);
  });

  it('rejects a circle whose centre is inside but that sticks out', () => {
    expect(contains(circle(-10, 50, 100))).toBe(false);
  });

  it('applies the collision tolerance at the wall', () => {
    const tolerance = COLLISION_EPSILON_CM / 2;

    expect(contains(rectangle(480 + tolerance, 0, 120, 300))).toBe(true);
    expect(contains(circle(-tolerance, 0, 300))).toBe(true);
  });
});
