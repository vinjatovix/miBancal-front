import type { BoundingBox, Point } from './layoutGeometry';

function viewBoxBounds(viewBox: string): BoundingBox | null {
  const [x, y, width, height] = viewBox.split(/\s+/).map(Number);
  if ([x, y, width, height].some((value) => !Number.isFinite(value))) {
    return null;
  }
  return { minX: x, minY: y, maxX: x + width, maxY: y + height };
}

export function viewBoxCenter(viewBox: string): Point {
  const bounds = viewBoxBounds(viewBox);
  if (!bounds) return { x: 0, y: 0 };
  return {
    x: (bounds.minX + bounds.maxX) / 2,
    y: (bounds.minY + bounds.maxY) / 2
  };
}

export function floorBounds(
  viewBox: string,
  floorWidth: number | null,
  floorHeight: number | null
): BoundingBox | null {
  if (
    floorWidth !== null &&
    floorHeight !== null &&
    floorWidth > 0 &&
    floorHeight > 0
  ) {
    return { minX: 0, minY: 0, maxX: floorWidth, maxY: floorHeight };
  }
  return viewBoxBounds(viewBox);
}
