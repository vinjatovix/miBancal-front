import type { BedShape } from '../../../src/types/Bed/BedShape';

export function buildRectangleShape(): BedShape {
  return { kind: 'rectangle' };
}

export function buildCircleShape(): BedShape {
  return { kind: 'circle' };
}

export function buildUnknownShape(): BedShape {
  return {
    kind: 'polygon',
    vertices: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 50, y: 80 }
    ]
  };
}
