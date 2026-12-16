import type { ViewportCoordinates } from './viewportTransition';

export function visibleViewBox(
  viewBox: string,
  { zoom, panX, panY }: ViewportCoordinates
): string {
  const values = viewBox.trim().split(/\s+/).map(Number);
  const [x = 0, y = 0, width = 0, height = 0] = values;
  if (values.length !== 4 || !values.every(Number.isFinite) || zoom <= 0) {
    return viewBox;
  }
  const visibleWidth = width / zoom;
  const visibleHeight = height / zoom;
  const centerX = x + width / 2 - panX / zoom;
  const centerY = y + height / 2 - panY / zoom;
  return [
    centerX - visibleWidth / 2,
    centerY - visibleHeight / 2,
    visibleWidth,
    visibleHeight
  ].join(' ');
}
