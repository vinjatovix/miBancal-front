import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';

export const HOLE_SPREAD_RADIUS_CM = 0.35;

export function generateHoleOffsets(count: number): readonly Coordinates[] {
  if (count <= 1) {
    return [{ x: 0, y: 0 }];
  }

  const offsets: Coordinates[] = [];
  const step = (2 * Math.PI) / count;

  for (let i = 0; i < count; i += 1) {
    const angle = i * step;
    offsets.push({
      x: Math.round(HOLE_SPREAD_RADIUS_CM * Math.cos(angle) * 1000) / 1000,
      y: Math.round(HOLE_SPREAD_RADIUS_CM * Math.sin(angle) * 1000) / 1000
    });
  }

  return offsets;
}
