import { describe, expect, it } from 'vitest';

import type { BedPlacement } from '../../../../src/shared/utils/bedShape/bedShapeTypes';
import { recenterPlacement } from '../../../../src/shared/utils/bedShape/recenterPlacement';
import {
  buildCircleShape,
  buildRectangleShape
} from '../../../fixtures/beds/buildBedShape';

function centreOf(placement: BedPlacement): { x: number; y: number } {
  const radians = (placement.rotation * Math.PI) / 180;
  const halfW = placement.width / 2;
  const halfH = placement.height / 2;
  return {
    x:
      placement.position.x +
      halfW * Math.cos(radians) -
      halfH * Math.sin(radians),
    y:
      placement.position.y +
      halfW * Math.sin(radians) +
      halfH * Math.cos(radians)
  };
}

function rectangleAt(rotation: number): BedPlacement {
  return {
    shape: buildRectangleShape(),
    width: 120,
    height: 240,
    position: { x: 300, y: 200 },
    rotation
  };
}

function expectSameCentre(before: BedPlacement, after: BedPlacement): void {
  const a = centreOf(before);
  const b = centreOf(after);
  expect(Math.abs(a.x - b.x)).toBeLessThan(1e-9);
  expect(Math.abs(a.y - b.y)).toBeLessThan(1e-9);
}

describe('recenterPlacement', () => {
  it.each([0, 30, 90, 210])(
    'keeps the centre when a rectangle rotated %i° becomes round',
    (rotation) => {
      const previous = rectangleAt(rotation);
      const next = { shape: buildCircleShape(), width: 60, height: 60 };

      const result = recenterPlacement(previous, next);

      expect(result.rotation).toBe(0);
      expectSameCentre(previous, { ...next, ...result });
    }
  );

  it('keeps the rotation of a rectangle that stays a rectangle', () => {
    const previous = rectangleAt(30);
    const next = { shape: buildRectangleShape(), width: 100, height: 100 };

    const result = recenterPlacement(previous, next);

    expect(result.rotation).toBe(30);
    expectSameCentre(previous, { ...next, ...result });
  });

  it('grows around the centre when only the width changes', () => {
    const previous = rectangleAt(0);
    const next = { shape: buildRectangleShape(), width: 160, height: 240 };

    expect(recenterPlacement(previous, next)).toEqual({
      position: { x: 280, y: 200 },
      rotation: 0
    });
  });

  it('keeps the centre when a circle becomes a rectangle', () => {
    const previous: BedPlacement = {
      shape: buildCircleShape(),
      width: 60,
      height: 60,
      position: { x: 10, y: 10 },
      rotation: 0
    };
    const next = { shape: buildRectangleShape(), width: 40, height: 100 };

    const result = recenterPlacement(previous, next);

    expect(result).toEqual({ position: { x: 20, y: -10 }, rotation: 0 });
  });

  it('measures the centre of a round bed without its stored rotation', () => {
    const previous: BedPlacement = {
      shape: buildCircleShape(),
      width: 60,
      height: 60,
      position: { x: 10, y: 10 },
      rotation: 45
    };
    const next = { shape: buildCircleShape(), width: 80, height: 80 };

    expect(recenterPlacement(previous, next)).toEqual({
      position: { x: 0, y: 0 },
      rotation: 0
    });
  });
});
