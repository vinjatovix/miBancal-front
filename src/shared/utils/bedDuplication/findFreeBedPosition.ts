import type { ResolvedGreenhouse } from '../../../components/beds/layout/utils/layoutTypes';
import type { BedPosition } from '../../../types/Location/LocationLayout';
import type { BedPlacement } from '../bedShape/bedShapeTypes';
import { greenhouseToPlacement } from '../greenhouse/greenhousePlacement';
import { COPY_CLEARANCE_CM } from './bedDuplicationTypes';
import { findCopyPlacements } from './findCopyPlacements';
import {
  bodyOf,
  inflatedBodyOf,
  isFree,
  type PlacementFrame
} from './placementProbe';

const PLAN_ORIGIN: BedPosition = { x: 0, y: 0 };

export interface FreeBedPositionInput {
  readonly bed: Pick<BedPlacement, 'width' | 'height' | 'shape'>;
  readonly placedBeds: readonly BedPlacement[];
  readonly placedGreenhouses: readonly ResolvedGreenhouse[];
  readonly frame: PlacementFrame;
}

export function findFreeBedPosition({
  bed,
  placedBeds,
  placedGreenhouses,
  frame
}: FreeBedPositionInput): BedPosition {
  const { width, height, shape } = bed;
  const source = { width, height, shape, position: PLAN_ORIGIN, rotation: 0 };
  const obstacles = [
    ...placedBeds,
    ...placedGreenhouses.map(greenhouseToPlacement)
  ];
  if (
    isFree(inflatedBodyOf(source, COPY_CLEARANCE_CM), obstacles.map(bodyOf))
  ) {
    return PLAN_ORIGIN;
  }
  const [placement] = findCopyPlacements({
    source,
    copies: 1,
    obstacles,
    frame
  });
  return placement.position;
}
