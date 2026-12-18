import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';

const HIT_POLYGON_SIDES = 24;
const SAME_POSITION_CM = 1e-9;

interface HalfPlane {
  readonly normal: Coordinates;
  readonly offset: number;
}

function circumscribedPolygon(
  center: Coordinates,
  radius: number
): readonly Coordinates[] {
  const vertexRadius = radius / Math.cos(Math.PI / HIT_POLYGON_SIDES);
  return Array.from({ length: HIT_POLYGON_SIDES }, (_, index) => {
    const angle = (2 * Math.PI * index) / HIT_POLYGON_SIDES;
    return {
      x: center.x + vertexRadius * Math.cos(angle),
      y: center.y + vertexRadius * Math.sin(angle)
    };
  });
}

function bisectorHalfPlane(
  center: Coordinates,
  neighbor: Coordinates
): HalfPlane {
  const normal = { x: neighbor.x - center.x, y: neighbor.y - center.y };
  const midX = (center.x + neighbor.x) / 2;
  const midY = (center.y + neighbor.y) / 2;
  return { normal, offset: normal.x * midX + normal.y * midY };
}

function signedDistance(plane: HalfPlane, point: Coordinates): number {
  return plane.normal.x * point.x + plane.normal.y * point.y - plane.offset;
}

function crossing(
  from: Coordinates,
  to: Coordinates,
  fromDistance: number,
  toDistance: number
): Coordinates {
  const ratio = fromDistance / (fromDistance - toDistance);
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio
  };
}

function clipByHalfPlane(
  polygon: readonly Coordinates[],
  plane: HalfPlane
): readonly Coordinates[] {
  const clipped: Coordinates[] = [];
  polygon.forEach((current, index) => {
    const previous = polygon[(index + polygon.length - 1) % polygon.length];
    const currentDistance = signedDistance(plane, current);
    const previousDistance = signedDistance(plane, previous);
    if (currentDistance <= 0 !== previousDistance <= 0) {
      clipped.push(
        crossing(previous, current, previousDistance, currentDistance)
      );
    }
    if (currentDistance <= 0) clipped.push(current);
  });
  return clipped;
}

export function holeHitPolygon(
  center: Coordinates,
  neighbors: readonly Coordinates[],
  hitRadiusCm: number
): readonly Coordinates[] {
  return neighbors
    .filter((neighbor) => {
      const distance = Math.hypot(neighbor.x - center.x, neighbor.y - center.y);
      return distance > SAME_POSITION_CM && distance < 2 * hitRadiusCm;
    })
    .reduce(
      (polygon, neighbor) =>
        clipByHalfPlane(polygon, bisectorHalfPlane(center, neighbor)),
      circumscribedPolygon(center, hitRadiusCm)
    );
}
