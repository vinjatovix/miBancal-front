import type { Point } from './bedShapeTypes';

export function rotateVector(vector: Point, angleDegrees: number): Point {
  const radians = (angleDegrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return {
    x: vector.x * cos - vector.y * sin,
    y: vector.x * sin + vector.y * cos
  };
}

export function translate(origin: Point, offset: Point): Point {
  return { x: origin.x + offset.x, y: origin.y + offset.y };
}
