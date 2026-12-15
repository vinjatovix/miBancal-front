import { describe, expect, it } from 'vitest';

import { rectAabb } from '../../../../src/components/beds/layout/utils/layoutGeometry';
import { bedFootprint } from '../../../../src/shared/utils/bedShape/bedShapeGeometry';
import type { BedPlacement } from '../../../../src/shared/utils/bedShape/bedShapeTypes';
import {
  findOverlappingBedIds,
  footprintAabb,
  footprintsOverlap
} from '../../../../src/shared/utils/bedShape/footprintOverlap';
import {
  buildCircleShape,
  buildRectangleShape,
  buildUnknownShape
} from '../../../fixtures/beds/buildBedShape';

function circle(x: number, y: number, diameter = 60): BedPlacement {
  return {
    shape: buildCircleShape(),
    width: diameter,
    height: diameter,
    position: { x, y },
    rotation: 0
  };
}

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

function overlap(a: BedPlacement, b: BedPlacement): boolean {
  return footprintsOverlap(bedFootprint(a), bedFootprint(b));
}

describe('footprintsOverlap', () => {
  it('treats two circles whose centres are one diameter apart as touching', () => {
    expect(overlap(circle(0, 0), circle(60, 0))).toBe(false);
  });

  it('detects two circles whose centres are closer than one diameter', () => {
    expect(overlap(circle(0, 0), circle(59, 0))).toBe(true);
  });

  it('allows a rectangle in the free corner of the square around a circle', () => {
    expect(overlap(circle(0, 0), rectangle(0, 0, 8, 8))).toBe(false);
  });

  it('detects a rectangle that reaches into the circle', () => {
    expect(overlap(circle(0, 0), rectangle(0, 25, 10, 10))).toBe(true);
  });

  it('detects a rectangle listed before the circle it reaches into', () => {
    expect(overlap(rectangle(0, 25, 10, 10), circle(0, 0))).toBe(true);
  });

  it('allows a rectangle listed before the circle in the free corner', () => {
    expect(overlap(rectangle(0, 0, 8, 8), circle(0, 0))).toBe(false);
  });

  it('keeps apart rotated rectangles whose bounding boxes cross', () => {
    const diagonal = rectangle(0, 0, 100, 10, 45);
    const aside = rectangle(50, 5, 10, 10);

    expect(overlap(diagonal, aside)).toBe(false);
    expect(overlap(aside, diagonal)).toBe(false);
  });

  it('detects a circle whose centre lies inside a rectangle', () => {
    expect(overlap(circle(10, 10, 20), rectangle(0, 0, 200, 200))).toBe(true);
  });

  it('detects rotated rectangles that cross without sharing vertices', () => {
    const horizontal = rectangle(0, 40, 100, 20);
    const vertical = rectangle(60, 0, 100, 20, 90);

    expect(overlap(horizontal, vertical)).toBe(true);
  });

  it('treats rectangles that only touch as not overlapping', () => {
    expect(overlap(rectangle(0, 0, 50, 50), rectangle(50, 0, 50, 50))).toBe(
      false
    );
  });

  it('treats a circle that only touches a rectangle as not overlapping', () => {
    expect(overlap(circle(0, 0), rectangle(60, 0, 40, 60))).toBe(false);
  });

  it('keeps apart rectangles separated on one axis', () => {
    expect(overlap(rectangle(0, 0, 50, 50), rectangle(0, 80, 50, 50))).toBe(
      false
    );
  });
});

describe('footprintAabb', () => {
  it('bounds a circle with its square', () => {
    expect(footprintAabb(bedFootprint(circle(10, 20)))).toEqual({
      minX: 10,
      minY: 20,
      maxX: 70,
      maxY: 80
    });
  });

  it('bounds a rotated rectangle like the layout box', () => {
    const placed = rectangle(100, 50, 80, 120, 30);

    const box = footprintAabb(bedFootprint(placed));
    const expected = rectAabb(placed);

    expect(box.minX).toBeCloseTo(expected.minX, 9);
    expect(box.minY).toBeCloseTo(expected.minY, 9);
    expect(box.maxX).toBeCloseTo(expected.maxX, 9);
    expect(box.maxY).toBeCloseTo(expected.maxY, 9);
  });

  it('bounds an unknown shape like its rectangle', () => {
    const unknown = { ...rectangle(0, 0, 40, 30), shape: buildUnknownShape() };

    expect(footprintAabb(bedFootprint(unknown))).toEqual(rectAabb(unknown));
  });
});

describe('findOverlappingBedIds', () => {
  it('returns both beds of every overlapping pair', () => {
    const beds = [
      { id: 'round', ...circle(0, 0) },
      { id: 'crossing', ...rectangle(0, 25, 10, 10) },
      { id: 'apart', ...rectangle(500, 500, 10, 10) }
    ];

    expect(findOverlappingBedIds(beds)).toEqual(['round', 'crossing']);
  });

  it('finds a rectangle listed before the circle it overlaps', () => {
    const beds = [
      { id: 'crossing', ...rectangle(0, 25, 10, 10) },
      { id: 'round', ...circle(0, 0) }
    ];

    expect(findOverlappingBedIds(beds)).toEqual(['crossing', 'round']);
  });

  it('returns nothing without overlaps', () => {
    const beds = [
      { id: 'round', ...circle(0, 0) },
      { id: 'corner', ...rectangle(0, 0, 8, 8) }
    ];

    expect(findOverlappingBedIds(beds)).toEqual([]);
  });
});
