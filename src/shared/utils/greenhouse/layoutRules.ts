import type { ResolvedGreenhouse } from '../../../components/beds/layout/utils/layoutTypes';
import { boxesIntersect } from '../bedDuplication/placementProbe';
import { bedFootprint } from '../bedShape/bedShapeGeometry';
import type {
  BedPlacement,
  BoundingBox,
  Footprint
} from '../bedShape/bedShapeTypes';
import {
  footprintContains,
  type PolygonFootprint
} from '../bedShape/footprintContainment';
import { footprintAabb, footprintsOverlap } from '../bedShape/footprintOverlap';
import { greenhouseFootprint } from './greenhousePlacement';

export type LayoutBed = BedPlacement & { readonly id: string };

export interface WallCrossing {
  readonly bedId: string;
  readonly greenhouseId: string;
}

export interface LayoutViolations {
  readonly greenhouseOverlaps: readonly (readonly [string, string])[];
  readonly wallCrossings: readonly WallCrossing[];
}

export interface LayoutRulesInput {
  readonly beds: readonly LayoutBed[];
  readonly greenhouses: readonly ResolvedGreenhouse[];
}

interface Body<F extends Footprint> {
  readonly id: string;
  readonly footprint: F;
  readonly box: BoundingBox;
}

function bodyOf<F extends Footprint>(id: string, footprint: F): Body<F> {
  return { id, footprint, box: footprintAabb(footprint) };
}

function greenhouseBodies(
  greenhouses: readonly ResolvedGreenhouse[]
): readonly Body<PolygonFootprint>[] {
  return greenhouses.map((greenhouse) =>
    bodyOf(greenhouse.id, greenhouseFootprint(greenhouse))
  );
}

function crossesWallBody(
  bed: Body<Footprint>,
  wall: Body<PolygonFootprint>
): boolean {
  return (
    boxesIntersect(bed.box, wall.box) &&
    footprintsOverlap(bed.footprint, wall.footprint) &&
    !footprintContains(wall.footprint, bed.footprint)
  );
}

export function crossesWall(
  bed: BedPlacement,
  greenhouse: ResolvedGreenhouse
): boolean {
  return crossesWallBody(
    bodyOf('', bedFootprint(bed)),
    bodyOf(greenhouse.id, greenhouseFootprint(greenhouse))
  );
}

function overlappingGreenhouses(
  walls: readonly Body<PolygonFootprint>[]
): readonly (readonly [string, string])[] {
  return walls.flatMap((wall, index) =>
    walls
      .slice(index + 1)
      .filter(
        (other) =>
          boxesIntersect(wall.box, other.box) &&
          footprintsOverlap(wall.footprint, other.footprint)
      )
      .map((other) => [wall.id, other.id] as const)
  );
}

export function findLayoutViolations({
  beds,
  greenhouses
}: LayoutRulesInput): LayoutViolations {
  const walls = greenhouseBodies(greenhouses);
  const wallCrossings = beds.flatMap((bed) => {
    const body = bodyOf(bed.id, bedFootprint(bed));
    return walls
      .filter((wall) => crossesWallBody(body, wall))
      .map((wall) => ({ bedId: bed.id, greenhouseId: wall.id }));
  });
  return { greenhouseOverlaps: overlappingGreenhouses(walls), wallCrossings };
}

export function containingGreenhouse(
  bed: BedPlacement,
  greenhouses: readonly ResolvedGreenhouse[]
): ResolvedGreenhouse | null {
  const body = bodyOf('', bedFootprint(bed));
  return (
    greenhouses.find((greenhouse) => {
      const wall = bodyOf(greenhouse.id, greenhouseFootprint(greenhouse));
      return (
        boxesIntersect(body.box, wall.box) &&
        footprintContains(wall.footprint, body.footprint)
      );
    }) ?? null
  );
}
