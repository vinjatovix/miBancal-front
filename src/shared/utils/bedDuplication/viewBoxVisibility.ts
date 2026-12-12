import type { BoundingBox } from '../bedShape/bedShapeTypes';

export function isBoxInsideViewBox(box: BoundingBox, viewBox: string): boolean {
  const [x, y, width, height] = viewBox.split(/\s+/).map(Number);
  if ([x, y, width, height].some((value) => !Number.isFinite(value))) {
    return true;
  }
  return (
    box.minX >= x &&
    box.minY >= y &&
    box.maxX <= x + width &&
    box.maxY <= y + height
  );
}
