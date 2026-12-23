import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import { BRUSH_SPACING_SAFETY_CM } from '../../../../components/beds/visualizer/utils/brushGeometry';
import { SEEDBED_TYPE } from '../../../../types/Bed/Bed';
import { generateHexagonalHoleCandidates } from '../../../../shared/utils/sowingHole/holeLayout';
import type {
  CropPlacementItem,
  PlantingBed,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { evaluateStoredPlacement } from './layoutPlantingOperations';

export const TRANSPLANT_GESTURES = {
  point: 'point',
  line: 'line'
} as const;

export type TransplantGesture =
  | { readonly kind: typeof TRANSPLANT_GESTURES.point; readonly at: Point }
  | {
      readonly kind: typeof TRANSPLANT_GESTURES.line;
      readonly from: Point;
      readonly to: Point;
    };

export const TRANSPLANT_CONFLICTS = {
  collision: 'collision',
  outOfBounds: 'outOfBounds'
} as const;

export type TransplantConflict =
  (typeof TRANSPLANT_CONFLICTS)[keyof typeof TRANSPLANT_CONFLICTS];

export interface DistributeTransplantParams {
  readonly bed: PlantingBed;
  readonly destinationCrops: readonly CropPlacementItem[];
  readonly placed: readonly CropPlacementItem[];
  readonly pending: readonly UnplacedCrop[];
  readonly gesture: TransplantGesture;
}

export interface TransplantDistribution {
  readonly positions: ReadonlyMap<string, Point>;
  readonly unfitted: readonly string[];
}

interface Row {
  readonly origin: Point;
  readonly direction: Point;
  readonly limit: number;
}

function rowFor(gesture: TransplantGesture): Row {
  if (gesture.kind === TRANSPLANT_GESTURES.point) {
    return {
      origin: gesture.at,
      direction: { x: 1, y: 0 },
      limit: Number.POSITIVE_INFINITY
    };
  }
  const dx = gesture.to.x - gesture.from.x;
  const dy = gesture.to.y - gesture.from.y;
  const length = Math.hypot(dx, dy);
  if (length === 0)
    return rowFor({ kind: TRANSPLANT_GESTURES.point, at: gesture.from });
  return {
    origin: gesture.from,
    direction: { x: dx / length, y: dy / length },
    limit: length
  };
}

function pointOnRow(row: Row, distance: number): Point {
  return {
    x: row.origin.x + row.direction.x * distance,
    y: row.origin.y + row.direction.y * distance
  };
}

export function conflictAt(
  bed: PlantingBed,
  crop: UnplacedCrop,
  position: Point,
  obstacles: readonly CropPlacementItem[]
): TransplantConflict | null {
  const evaluation = evaluateStoredPlacement(
    bed,
    position,
    crop.vitalRadius,
    obstacles,
    crop.id
  );
  if (evaluation.isOutOfBounds) return TRANSPLANT_CONFLICTS.outOfBounds;
  return evaluation.hasCollision ? TRANSPLANT_CONFLICTS.collision : null;
}

function asPlaced(crop: UnplacedCrop, position: Point): CropPlacementItem {
  return { ...crop, position };
}

interface Assignment {
  readonly positions: Map<string, Point>;
  readonly obstacles: CropPlacementItem[];
}

function assign(
  assignment: Assignment,
  crop: UnplacedCrop,
  position: Point
): void {
  assignment.positions.set(crop.id, position);
  assignment.obstacles.push(asPlaced(crop, position));
}

function startAssignment(params: DistributeTransplantParams): Assignment {
  return {
    positions: new Map(),
    obstacles: [...params.destinationCrops, ...params.placed]
  };
}

interface RowCursor {
  distance: number;
  radius: number | null;
}

function fitOnRow(
  params: DistributeTransplantParams,
  assignment: Assignment,
  row: Row,
  cursor: RowCursor,
  crop: UnplacedCrop
): boolean {
  const radius = crop.vitalRadius;
  let distance =
    cursor.radius === null
      ? cursor.distance
      : cursor.distance + cursor.radius + radius + BRUSH_SPACING_SAFETY_CM;
  while (distance <= row.limit) {
    const position = pointOnRow(row, distance);
    const conflict = conflictAt(
      params.bed,
      crop,
      position,
      assignment.obstacles
    );
    if (conflict === TRANSPLANT_CONFLICTS.outOfBounds && distance > 0)
      return false;
    if (conflict === null) {
      assign(assignment, crop, position);
      cursor.distance = distance;
      cursor.radius = radius;
      return true;
    }
    distance += 2 * radius + BRUSH_SPACING_SAFETY_CM;
  }
  return false;
}

function distributeOnRow(
  params: DistributeTransplantParams
): TransplantDistribution {
  const row = rowFor(params.gesture);
  const assignment = startAssignment(params);
  const cursor: RowCursor = { distance: 0, radius: null };
  const unfitted: string[] = [];
  let full = false;
  for (const crop of params.pending) {
    full = full || !fitOnRow(params, assignment, row, cursor, crop);
    if (full) unfitted.push(crop.id);
  }
  return { positions: assignment.positions, unfitted };
}

function ringCentre(gesture: TransplantGesture): Point {
  return gesture.kind === TRANSPLANT_GESTURES.point ? gesture.at : gesture.to;
}

function distributeInRings(
  params: DistributeTransplantParams
): TransplantDistribution {
  const candidates = generateHexagonalHoleCandidates(
    ringCentre(params.gesture)
  );
  const assignment = startAssignment(params);
  const unfitted: string[] = [];
  let next = 0;
  for (const crop of params.pending) {
    while (
      next < candidates.length &&
      conflictAt(params.bed, crop, candidates[next], assignment.obstacles)
    ) {
      next += 1;
    }
    if (next < candidates.length) {
      assign(assignment, crop, candidates[next]);
      next += 1;
    } else {
      unfitted.push(crop.id);
    }
  }
  return { positions: assignment.positions, unfitted };
}

export function distributeTransplant(
  params: DistributeTransplantParams
): TransplantDistribution {
  return params.bed.bedType === SEEDBED_TYPE
    ? distributeInRings(params)
    : distributeOnRow(params);
}

export function evaluateTransplantConflicts(
  bed: PlantingBed,
  destinationCrops: readonly CropPlacementItem[],
  crops: readonly UnplacedCrop[],
  positions: ReadonlyMap<string, Point>
): ReadonlyMap<string, TransplantConflict> {
  const placed = crops.flatMap((crop) => {
    const position = positions.get(crop.id);
    return position ? [asPlaced(crop, position)] : [];
  });
  const obstacles = [...destinationCrops, ...placed];
  const conflicts = new Map<string, TransplantConflict>();
  for (const crop of placed) {
    const conflict = conflictAt(bed, crop, crop.position, obstacles);
    if (conflict) conflicts.set(crop.id, conflict);
  }
  return conflicts;
}
