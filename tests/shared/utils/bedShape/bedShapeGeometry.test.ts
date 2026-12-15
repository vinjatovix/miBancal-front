import { describe, expect, it } from 'vitest';

import {
  bedCenter,
  bedFootprint,
  effectiveRotation,
  geometryForShape,
  isLocalDiscInBed
} from '../../../../src/shared/utils/bedShape/bedShapeGeometry';
import { circleGeometry } from '../../../../src/shared/utils/bedShape/circleGeometry';
import { rectangleGeometry } from '../../../../src/shared/utils/bedShape/rectangleGeometry';
import {
  buildCircleShape,
  buildRectangleShape,
  buildUnknownShape
} from '../../../fixtures/beds/buildBedShape';

describe('geometryForShape', () => {
  it('falls back to the rectangle for an unknown kind', () => {
    const unknown = buildUnknownShape();

    expect(unknown.kind).toBe('polygon');
    expect(geometryForShape(unknown)).toBe(rectangleGeometry);
  });

  it('returns the circle geometry for a round shape', () => {
    expect(geometryForShape(buildCircleShape())).toBe(circleGeometry);
  });

  it('returns the rectangle geometry for a rectangle', () => {
    expect(geometryForShape(buildRectangleShape())).toBe(rectangleGeometry);
  });
});

describe('effectiveRotation', () => {
  it('ignores the rotation of a round bed', () => {
    expect(effectiveRotation({ shape: buildCircleShape(), rotation: 90 })).toBe(
      0
    );
  });

  it.each([
    ['rectangle', buildRectangleShape()],
    ['unknown', buildUnknownShape()]
  ])('keeps the rotation of a %s bed', (_, shape) => {
    expect(effectiveRotation({ shape, rotation: 30 })).toBe(30);
  });
});

describe('bedFootprint', () => {
  it('delegates to the geometry of the shape', () => {
    const placement = {
      shape: buildCircleShape(),
      width: 60,
      height: 60,
      position: { x: 10, y: 20 },
      rotation: 45
    };

    expect(bedFootprint(placement)).toEqual(
      circleGeometry.footprint(placement)
    );
  });
});

describe('bedCenter', () => {
  it('rotates the half diagonal of a rectangle around its origin', () => {
    const center = bedCenter({
      shape: buildRectangleShape(),
      width: 100,
      height: 40,
      position: { x: 0, y: 0 },
      rotation: 90
    });

    expect(center.x).toBeCloseTo(-20, 9);
    expect(center.y).toBeCloseTo(50, 9);
  });

  it('ignores the stored rotation of a round bed', () => {
    expect(
      bedCenter({
        shape: buildCircleShape(),
        width: 60,
        height: 60,
        position: { x: 10, y: 10 },
        rotation: 90
      })
    ).toEqual({ x: 40, y: 40 });
  });
});

describe('sizeDescription', () => {
  it('describes rectangles by their sides and circles by their diameter', () => {
    expect(geometryForShape(buildRectangleShape()).sizeDescription).toBe(
      'sides'
    );
    expect(geometryForShape(buildCircleShape()).sizeDescription).toBe(
      'diameter'
    );
  });
});

describe('isLocalDiscInBed', () => {
  const CORNER = { x: 2, y: 2 };

  it('applies the rectangle rule to a rectangle', () => {
    const bed = { width: 40, height: 40, shape: buildRectangleShape() };

    expect(isLocalDiscInBed(bed, CORNER, 1.5)).toBe(true);
    expect(isLocalDiscInBed(bed, { x: 1, y: 20 }, 1.5)).toBe(false);
  });

  it('applies the circle rule to a circle', () => {
    const bed = { width: 40, height: 40, shape: buildCircleShape() };

    expect(isLocalDiscInBed(bed, CORNER, 1.5)).toBe(false);
    expect(isLocalDiscInBed(bed, { x: 20, y: 20 }, 1.5)).toBe(true);
  });

  it('applies the rectangle rule to an unknown shape', () => {
    const bed = { width: 40, height: 40, shape: buildUnknownShape() };

    expect(isLocalDiscInBed(bed, CORNER, 1.5)).toBe(true);
    expect(isLocalDiscInBed(bed, { x: 39, y: 20 }, 1.5)).toBe(false);
  });
});
