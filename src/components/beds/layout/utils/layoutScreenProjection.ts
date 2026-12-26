import type { BoundingBox, Point } from './layoutGeometry';

export interface LayoutProjection {
  readonly viewBox: string;
  readonly size: { readonly width: number; readonly height: number };
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
}

interface ParsedViewBox {
  readonly minX: number;
  readonly minY: number;
  readonly width: number;
  readonly height: number;
}

export const DEFAULT_MAX_ZOOM = 5;
const MAX_PX_PER_CM = 20;

function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

export function layoutMaxZoom(basePxPerCm: number): number {
  if (!isPositive(basePxPerCm)) return DEFAULT_MAX_ZOOM;
  return Math.max(DEFAULT_MAX_ZOOM, MAX_PX_PER_CM / basePxPerCm);
}

function parseViewBox(viewBox: string): ParsedViewBox | null {
  const values = viewBox.trim().split(/\s+/).map(Number);
  if (values.length !== 4 || !values.every(Number.isFinite)) return null;
  const [minX, minY, width, height] = values;
  if (!isPositive(width) || !isPositive(height)) return null;
  return { minX, minY, width, height };
}

export function viewBoxPixelScale(
  viewBox: string,
  size: LayoutProjection['size']
): number {
  const parsed = parseViewBox(viewBox);
  if (!parsed || !isPositive(size.width) || !isPositive(size.height)) return 0;
  return Math.min(size.width / parsed.width, size.height / parsed.height);
}

export function projectLayoutPoint(
  point: Point,
  projection: LayoutProjection
): Point {
  const parsed = parseViewBox(projection.viewBox);
  const scale = viewBoxPixelScale(projection.viewBox, projection.size);
  if (!parsed || scale === 0) return { x: 0, y: 0 };
  const centerX = parsed.minX + parsed.width / 2;
  const centerY = parsed.minY + parsed.height / 2;
  const offsetX = (projection.size.width - scale * parsed.width) / 2;
  const offsetY = (projection.size.height - scale * parsed.height) / 2;
  const { zoom, panX, panY } = projection;
  return {
    x:
      offsetX +
      scale * (panX + centerX + zoom * (point.x - centerX) - parsed.minX),
    y:
      offsetY +
      scale * (panY + centerY + zoom * (point.y - centerY) - parsed.minY)
  };
}

export function projectLayoutBox(
  box: BoundingBox,
  projection: LayoutProjection
): BoundingBox {
  const topLeft = projectLayoutPoint({ x: box.minX, y: box.minY }, projection);
  const bottomRight = projectLayoutPoint(
    { x: box.maxX, y: box.maxY },
    projection
  );
  return {
    minX: topLeft.x,
    minY: topLeft.y,
    maxX: bottomRight.x,
    maxY: bottomRight.y
  };
}

export function clientPointToGlobal(
  group: SVGGraphicsElement | null,
  clientX: number,
  clientY: number
): Point | null {
  const ctm = group?.getScreenCTM?.();
  if (!ctm || typeof DOMPoint === 'undefined') return null;
  const point = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  return { x: point.x, y: point.y };
}
