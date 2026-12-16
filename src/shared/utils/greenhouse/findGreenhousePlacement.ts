import type { ResolvedGreenhouse } from '../../../components/beds/layout/utils/layoutTypes';
import type { BedPosition } from '../../../types/Location/LocationLayout';
import { COPY_CLEARANCE_CM } from '../bedDuplication/bedDuplicationTypes';
import {
  bodyOf,
  inflatedBodyOf,
  isFree,
  unionOfBoxes,
  type ProbeBody
} from '../bedDuplication/placementProbe';
import {
  spiralCandidates,
  spiralStep
} from '../bedDuplication/spiralCandidates';
import type { BoundingBox } from '../bedShape/bedShapeTypes';
import { rotateVector } from '../bedShape/rotation';
import { greenhouseToPlacement } from './greenhousePlacement';
import type { LayoutBed } from './layoutRules';

export const MAX_GREENHOUSE_RINGS = 64;
const EXTRA_RINGS = 2;

export interface GreenhousePlacementInput {
  readonly width: number;
  readonly height: number;
  readonly rotation?: number;
  readonly visibleViewBox: string;
  readonly beds: readonly LayoutBed[];
  readonly greenhouses: readonly ResolvedGreenhouse[];
}

function viewBoxBox(viewBox: string): BoundingBox {
  const [x = 0, y = 0, width = 0, height = 0] = viewBox
    .split(/\s+/)
    .map(Number)
    .map((value) => (Number.isFinite(value) ? value : 0));
  return { minX: x, minY: y, maxX: x + width, maxY: y + height };
}

export function searchRings(
  candidate: BoundingBox,
  union: BoundingBox,
  step: number
): number {
  const reach = Math.max(
    candidate.minX - union.minX,
    candidate.minY - union.minY,
    union.maxX - candidate.maxX,
    union.maxY - candidate.maxY,
    0
  );
  return Math.min(MAX_GREENHOUSE_RINGS, Math.ceil(reach / step) + EXTRA_RINGS);
}

function candidateAt(
  width: number,
  height: number,
  rotation: number,
  position: BedPosition
): ResolvedGreenhouse {
  return { id: '', name: '', width, height, position, rotation };
}

export function findGreenhousePlacement({
  width,
  height,
  rotation = 0,
  visibleViewBox,
  beds,
  greenhouses
}: GreenhousePlacementInput): BedPosition | null {
  const view = viewBoxBox(visibleViewBox);
  const half = rotateVector({ x: width / 2, y: height / 2 }, rotation);
  const origin = {
    x: (view.minX + view.maxX) / 2 - half.x,
    y: (view.minY + view.maxY) / 2 - half.y
  };
  const walls = greenhouses.map((item) => bodyOf(greenhouseToPlacement(item)));
  const bedBodies = beds.map(bodyOf);
  const isValid = (position: BedPosition) => {
    const placement = greenhouseToPlacement(
      candidateAt(width, height, rotation, position)
    );
    return (
      isFree(bodyOf(placement), walls) &&
      isFree(inflatedBodyOf(placement, COPY_CLEARANCE_CM), bedBodies)
    );
  };
  if (isValid(origin)) return origin;
  const step = spiralStep(width, height);
  const placed: readonly ProbeBody[] = [...walls, ...bedBodies];
  const originBox = bodyOf(
    greenhouseToPlacement(candidateAt(width, height, rotation, origin))
  ).box;
  const union = unionOfBoxes([
    ...placed,
    { footprint: { type: 'polygon', vertices: [] }, box: view }
  ]);
  for (const { dx, dy } of spiralCandidates(
    step,
    searchRings(originBox, union, step)
  )) {
    const position = { x: origin.x + dx, y: origin.y + dy };
    if (isValid(position)) return position;
  }
  return null;
}
