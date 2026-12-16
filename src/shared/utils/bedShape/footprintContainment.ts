import {
  COLLISION_EPSILON_CM,
  type Footprint,
  type Point
} from './bedShapeTypes';

export type PolygonFootprint = Extract<Footprint, { type: 'polygon' }>;

interface Edge {
  readonly from: Point;
  readonly to: Point;
}

function edgesOf(vertices: readonly Point[]): readonly Edge[] {
  return vertices.map((from, index) => ({
    from,
    to: vertices[(index + 1) % vertices.length] ?? from
  }));
}

function orientation(vertices: readonly Point[]): number {
  const twiceArea = edgesOf(vertices).reduce(
    (sum, { from, to }) => sum + from.x * to.y - to.x * from.y,
    0
  );
  return twiceArea < 0 ? -1 : 1;
}

function insideDistance(point: Point, edge: Edge, sign: number): number {
  const dx = edge.to.x - edge.from.x;
  const dy = edge.to.y - edge.from.y;
  const length = Math.hypot(dx, dy) || 1;
  const cross = dx * (point.y - edge.from.y) - dy * (point.x - edge.from.x);
  return (sign * cross) / length;
}

function clearanceOf(point: Point, outer: PolygonFootprint): number {
  const sign = orientation(outer.vertices);
  return Math.min(
    ...edgesOf(outer.vertices).map((edge) => insideDistance(point, edge, sign))
  );
}

export function footprintContains(
  outer: PolygonFootprint,
  inner: Footprint
): boolean {
  if (inner.type === 'circle') {
    return (
      clearanceOf(inner.center, outer) >= inner.radius - COLLISION_EPSILON_CM
    );
  }
  return inner.vertices.every(
    (vertex) => clearanceOf(vertex, outer) >= -COLLISION_EPSILON_CM
  );
}
