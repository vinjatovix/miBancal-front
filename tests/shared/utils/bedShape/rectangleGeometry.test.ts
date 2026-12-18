import { describe, expect, it } from 'vitest';

import { rotatedRectVertices } from '../../../../src/components/beds/layout/utils/layoutGeometry';
import { rectangleGeometry } from '../../../../src/shared/utils/bedShape/rectangleGeometry';
import { buildRectangleShape } from '../../../fixtures/beds/buildBedShape';

const SIZE = { width: 80, height: 120 };

describe('rectangleGeometry', () => {
  it('allows rotation', () => {
    expect(rectangleGeometry.allowsRotation).toBe(true);
  });

  it.each([
    { x: 0, y: 0 },
    { x: 80, y: 120 },
    { x: 40, y: 0 },
    { x: 1, y: 119 }
  ])('contains the local point ($x, $y) including edges', (point) => {
    expect(rectangleGeometry.containsLocalPoint(SIZE, point)).toBe(true);
  });

  it.each([
    { x: -0.1, y: 10 },
    { x: 80.1, y: 10 },
    { x: 10, y: -1 },
    { x: 10, y: 121 }
  ])('rejects the local point ($x, $y)', (point) => {
    expect(rectangleGeometry.containsLocalPoint(SIZE, point)).toBe(false);
  });

  it('outlines its four local corners', () => {
    expect(rectangleGeometry.outline(SIZE)).toEqual({
      type: 'polygon',
      points: [
        { x: 0, y: 0 },
        { x: 80, y: 0 },
        { x: 80, y: 120 },
        { x: 0, y: 120 }
      ]
    });
  });

  it.each([0, 30, 90])(
    'rotates its footprint around the origin like the layout vertices (%i°)',
    (rotation) => {
      const placement = {
        ...SIZE,
        shape: buildRectangleShape(),
        position: { x: 200, y: 150 },
        rotation
      };

      const footprint = rectangleGeometry.footprint(placement);

      expect(footprint).toEqual({
        type: 'polygon',
        vertices: rotatedRectVertices(placement).map((vertex) => ({
          x: expect.closeTo(vertex.x, 9),
          y: expect.closeTo(vertex.y, 9)
        }))
      });
    }
  );
});

describe('rectangleGeometry.containsLocalDisc', () => {
  const SEEDBED = { width: 40, height: 30 };

  it.each([
    { x: 2, y: 2 },
    { x: 38.5, y: 28.5 }
  ])('contains a 1.5 cm disc centred at ($x, $y)', (center) => {
    expect(rectangleGeometry.containsLocalDisc(SEEDBED, center, 1.5)).toBe(
      true
    );
  });

  it.each([
    { x: 1, y: 15 },
    { x: 39, y: 15 }
  ])('does not contain a 1.5 cm disc centred at ($x, $y)', (center) => {
    expect(rectangleGeometry.containsLocalDisc(SEEDBED, center, 1.5)).toBe(
      false
    );
  });
});
