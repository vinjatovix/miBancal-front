import { describe, expect, it } from 'vitest';

import { circleGeometry } from '../../../../src/shared/utils/bedShape/circleGeometry';
import { buildCircleShape } from '../../../fixtures/beds/buildBedShape';

const SIZE = { width: 60, height: 60 };

describe('circleGeometry', () => {
  it('does not allow rotation', () => {
    expect(circleGeometry.allowsRotation).toBe(false);
  });

  it('does not contain a corner of its bounding square', () => {
    expect(circleGeometry.containsLocalPoint(SIZE, { x: 2, y: 2 })).toBe(false);
  });

  it.each([
    { x: 30, y: 30 },
    { x: 30, y: 0 },
    { x: 60, y: 30 }
  ])('contains the local point ($x, $y)', (point) => {
    expect(circleGeometry.containsLocalPoint(SIZE, point)).toBe(true);
  });

  it('outlines a circle centred in its square', () => {
    expect(circleGeometry.outline(SIZE)).toEqual({
      type: 'circle',
      cx: 30,
      cy: 30,
      r: 30
    });
  });

  it('centres its footprint on the square whatever the rotation', () => {
    const footprint = circleGeometry.footprint({
      ...SIZE,
      shape: buildCircleShape(),
      position: { x: 100, y: 200 },
      rotation: 90
    });

    expect(footprint).toEqual({
      type: 'circle',
      center: { x: 130, y: 230 },
      radius: 30
    });
  });
});

describe('circleGeometry.containsLocalDisc', () => {
  const ROUND_BED = { width: 40, height: 40 };

  it('contains a 1.5 cm disc at its centre', () => {
    expect(
      circleGeometry.containsLocalDisc(ROUND_BED, { x: 20, y: 20 }, 1.5)
    ).toBe(true);
  });

  it('contains a 1.5 cm disc 18.5 cm away from its centre', () => {
    expect(
      circleGeometry.containsLocalDisc(ROUND_BED, { x: 38.5, y: 20 }, 1.5)
    ).toBe(true);
  });

  it('does not contain a 1.5 cm disc 19 cm away from its centre', () => {
    expect(
      circleGeometry.containsLocalDisc(ROUND_BED, { x: 39, y: 20 }, 1.5)
    ).toBe(false);
  });
});
