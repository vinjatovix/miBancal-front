import { bedFootprint } from './bedShapeGeometry';
import {
  COLLISION_EPSILON_CM,
  type BedPlacement,
  type BoundingBox,
  type Footprint,
  type Point
} from './bedShapeTypes';

type PolygonFootprint = Extract<Footprint, { type: 'polygon' }>;
type CircleFootprint = Extract<Footprint, { type: 'circle' }>;

interface Projection {
  readonly min: number;
  readonly max: number;
}

function edgesOf(vertices: readonly Point[]): readonly [Point, Point][] {
  return vertices.map((vertex, index) => [
    vertex,
    vertices[(index + 1) % vertices.length] ?? vertex
  ]);
}

function edgeNormals(vertices: readonly Point[]): readonly Point[] {
  return edgesOf(vertices).map(([from, to]) => ({
    x: from.y - to.y,
    y: to.x - from.x
  }));
}

function project(vertices: readonly Point[], axis: Point): Projection {
  const length = Math.hypot(axis.x, axis.y) || 1;
  const values = vertices.map(
    (vertex) => (vertex.x * axis.x + vertex.y * axis.y) / length
  );
  return { min: Math.min(...values), max: Math.max(...values) };
}

function projectionsOverlap(a: Projection, b: Projection): boolean {
  return (
    a.max > b.min + COLLISION_EPSILON_CM && b.max > a.min + COLLISION_EPSILON_CM
  );
}

function polygonsOverlap(a: PolygonFootprint, b: PolygonFootprint): boolean {
  return [...edgeNormals(a.vertices), ...edgeNormals(b.vertices)].every(
    (axis) =>
      projectionsOverlap(project(a.vertices, axis), project(b.vertices, axis))
  );
}

function closestPointOnSegment(point: Point, from: Point, to: Point): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const raw =
    lengthSquared === 0
      ? 0
      : ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared;
  const t = Math.min(1, Math.max(0, raw));
  return { x: from.x + t * dx, y: from.y + t * dy };
}

function crossSign(point: Point, from: Point, to: Point): number {
  return Math.sign(
    (to.x - from.x) * (point.y - from.y) - (to.y - from.y) * (point.x - from.x)
  );
}

function isInsidePolygon(point: Point, vertices: readonly Point[]): boolean {
  const signs = edgesOf(vertices).map(([from, to]) =>
    crossSign(point, from, to)
  );
  return signs.every((sign) => sign > 0) || signs.every((sign) => sign < 0);
}

function circlePolygonOverlap(
  circle: CircleFootprint,
  polygon: PolygonFootprint
): boolean {
  if (isInsidePolygon(circle.center, polygon.vertices)) return true;
  const nearest = Math.min(
    ...edgesOf(polygon.vertices).map(([from, to]) => {
      const closest = closestPointOnSegment(circle.center, from, to);
      return Math.hypot(
        closest.x - circle.center.x,
        closest.y - circle.center.y
      );
    })
  );
  return nearest < circle.radius - COLLISION_EPSILON_CM;
}

function circlesOverlap(a: CircleFootprint, b: CircleFootprint): boolean {
  const distance = Math.hypot(a.center.x - b.center.x, a.center.y - b.center.y);
  return distance < a.radius + b.radius - COLLISION_EPSILON_CM;
}

export function footprintsOverlap(a: Footprint, b: Footprint): boolean {
  if (a.type === 'circle' && b.type === 'circle') return circlesOverlap(a, b);
  if (a.type === 'circle' && b.type === 'polygon') {
    return circlePolygonOverlap(a, b);
  }
  if (a.type === 'polygon' && b.type === 'circle') {
    return circlePolygonOverlap(b, a);
  }
  return a.type === 'polygon' && b.type === 'polygon' && polygonsOverlap(a, b);
}

export function footprintAabb(footprint: Footprint): BoundingBox {
  if (footprint.type === 'circle') {
    const { center, radius } = footprint;
    return {
      minX: center.x - radius,
      minY: center.y - radius,
      maxX: center.x + radius,
      maxY: center.y + radius
    };
  }
  const xs = footprint.vertices.map((vertex) => vertex.x);
  const ys = footprint.vertices.map((vertex) => vertex.y);
  return {
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys)
  };
}

export function bedAabb(placement: BedPlacement): BoundingBox {
  return footprintAabb(bedFootprint(placement));
}

export function bedsAabb(placements: readonly BedPlacement[]): BoundingBox {
  const boxes = placements.map((placement) => bedAabb(placement));
  return {
    minX: Math.min(...boxes.map((box) => box.minX)),
    minY: Math.min(...boxes.map((box) => box.minY)),
    maxX: Math.max(...boxes.map((box) => box.maxX)),
    maxY: Math.max(...boxes.map((box) => box.maxY))
  };
}

export function findOverlappingBedIds(
  beds: readonly (BedPlacement & { readonly id: string })[]
): readonly string[] {
  const entries = beds.map((bed) => ({
    id: bed.id,
    footprint: bedFootprint(bed)
  }));
  const overlapping = new Set<string>();
  entries.forEach((entry, index) => {
    for (const other of entries.slice(index + 1)) {
      if (footprintsOverlap(entry.footprint, other.footprint)) {
        overlapping.add(entry.id);
        overlapping.add(other.id);
      }
    }
  });
  return beds.map((bed) => bed.id).filter((id) => overlapping.has(id));
}
