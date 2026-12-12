import {
  bedCenter,
  bedFootprint,
  effectiveRotation
} from '../bedShape/bedShapeGeometry';
import type {
  BedPlacement,
  BoundingBox,
  Footprint
} from '../bedShape/bedShapeTypes';
import { footprintAabb, footprintsOverlap } from '../bedShape/footprintOverlap';
import { rotateVector } from '../bedShape/rotation';

export interface PlacementFrame {
  readonly width?: number | null;
  readonly height?: number | null;
}

export interface FrameBounds {
  readonly width: number;
  readonly height: number;
}

export function frameBounds(frame: PlacementFrame): FrameBounds | null {
  const { width, height } = frame;
  if (typeof width !== 'number' || typeof height !== 'number') return null;
  return { width, height };
}

export interface ProbeBody {
  readonly footprint: Footprint;
  readonly box: BoundingBox;
}

export function bodyOf(placement: BedPlacement): ProbeBody {
  const footprint = bedFootprint(placement);
  return { footprint, box: footprintAabb(footprint) };
}

export function inflatedBodyOf(
  placement: BedPlacement,
  clearance: number
): ProbeBody {
  const width = placement.width + 2 * clearance;
  const height = placement.height + 2 * clearance;
  const center = bedCenter(placement);
  const half = rotateVector(
    { x: width / 2, y: height / 2 },
    effectiveRotation(placement)
  );
  return bodyOf({
    ...placement,
    width,
    height,
    position: { x: center.x - half.x, y: center.y - half.y }
  });
}

export function boxesIntersect(a: BoundingBox, b: BoundingBox): boolean {
  return (
    a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY
  );
}

export function shiftBox(
  box: BoundingBox,
  dx: number,
  dy: number
): BoundingBox {
  return {
    minX: box.minX + dx,
    minY: box.minY + dy,
    maxX: box.maxX + dx,
    maxY: box.maxY + dy
  };
}

export function isFree(
  candidate: ProbeBody,
  obstacles: readonly ProbeBody[]
): boolean {
  return !obstacles.some(
    (obstacle) =>
      boxesIntersect(candidate.box, obstacle.box) &&
      footprintsOverlap(candidate.footprint, obstacle.footprint)
  );
}

export function isInsideFrame(
  box: BoundingBox,
  frame: PlacementFrame
): boolean {
  const bounds = frameBounds(frame);
  if (!bounds) return true;
  return (
    box.minX >= 0 &&
    box.minY >= 0 &&
    box.maxX <= bounds.width &&
    box.maxY <= bounds.height
  );
}

export function unionOfBoxes(bodies: readonly ProbeBody[]): BoundingBox {
  return {
    minX: Math.min(...bodies.map((body) => body.box.minX)),
    minY: Math.min(...bodies.map((body) => body.box.minY)),
    maxX: Math.max(...bodies.map((body) => body.box.maxX)),
    maxY: Math.max(...bodies.map((body) => body.box.maxY))
  };
}
