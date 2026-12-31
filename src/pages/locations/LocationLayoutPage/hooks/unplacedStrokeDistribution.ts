import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import { calculateDirectrix } from '../../../../components/beds/visualizer/utils/brushGeometry';
import { brushPatternPositions } from '../../../../components/beds/visualizer/utils/brushPatternPositions';
import { generateHexagonalHoleCandidates } from '../../../../shared/utils/sowingHole/holeLayout';
import { isOnCropMark } from '../../../../shared/utils/sowingHole/holeMarks';
import { SEEDBED_TYPE } from '../../../../types/Bed/Bed';
import {
  BRUSH_PATTERNS,
  type BrushDirectrix,
  type BrushPatternType
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  distributeOnCandidates,
  distributeOnRow,
  TRANSPLANT_CONFLICTS,
  type DistributionContext,
  type TransplantDistribution
} from './transplantDistribution';

const STROKE_MIN_CM = 2;
const SAME_ADVANCE_TOLERANCE_CM = 0.001;

export interface UnplacedStroke {
  readonly start: Point;
  readonly current: Point;
}

export function isTap({ start, current }: UnplacedStroke): boolean {
  return Math.hypot(current.x - start.x, current.y - start.y) < STROKE_MIN_CM;
}

function projection(point: Point, origin: Point, axis: Point): number {
  return (point.x - origin.x) * axis.x + (point.y - origin.y) * axis.y;
}

function inStrokeOrder(
  positions: readonly Point[],
  { start, unitVector, normalVector }: BrushDirectrix
): readonly Point[] {
  return positions
    .map((position) => ({
      position,
      advance: projection(position, start, unitVector),
      rightOffset: projection(position, start, normalVector)
    }))
    .sort((a, b) => {
      const difference = a.advance - b.advance;
      return Math.abs(difference) <= SAME_ADVANCE_TOLERANCE_CM
        ? a.rightOffset - b.rightOffset
        : difference;
    })
    .map(({ position }) => position);
}

function widestDiameter(crops: readonly UnplacedCrop[]): number {
  return 2 * Math.max(...crops.map((crop) => crop.vitalRadius));
}

function distributeFirst(
  context: DistributionContext,
  origin: Point
): TransplantDistribution {
  const [first, ...rest] = context.pending;
  const { positions, unfitted, omitted } = distributeOnRow(
    { ...context, pending: [first] },
    { origin, direction: { x: 1, y: 0 }, limit: 0 }
  );
  return {
    positions,
    omitted,
    unfitted: [...unfitted, ...rest.map((crop) => crop.id)]
  };
}

function distributeOnSeedbed(
  context: DistributionContext,
  stroke: UnplacedStroke
): TransplantDistribution {
  const { start, current } = stroke;
  const { destinationCrops, placed, pending } = context;
  if (
    isOnCropMark(current, destinationCrops) ||
    placed.some((crop) => isOnCropMark(current, [crop]))
  ) {
    return {
      positions: new Map(),
      unfitted: pending.map((crop) => crop.id),
      omitted: [
        {
          position: current,
          vitalRadius: pending[0].vitalRadius,
          conflict: TRANSPLANT_CONFLICTS.collision
        }
      ]
    };
  }
  return distributeOnCandidates(
    context,
    generateHexagonalHoleCandidates(isTap(stroke) ? start : current)
  );
}

const NOTHING_TO_PLACE: TransplantDistribution = {
  positions: new Map(),
  unfitted: [],
  omitted: []
};

export function distributeUnplacedStroke(
  context: DistributionContext,
  pattern: BrushPatternType,
  stroke: UnplacedStroke
): TransplantDistribution {
  if (context.pending.length === 0) return NOTHING_TO_PLACE;
  const { start, current } = stroke;
  if (context.bed.bedType === SEEDBED_TYPE) {
    return distributeOnSeedbed(context, stroke);
  }
  if (pattern === BRUSH_PATTERNS.individual) {
    return distributeFirst(context, current);
  }
  const directrix = calculateDirectrix(start, current);
  if (pattern === BRUSH_PATTERNS.singleRow) {
    return distributeOnRow(context, {
      origin: start,
      direction: directrix.unitVector,
      limit: directrix.lengthCm
    });
  }
  const positions = brushPatternPositions(
    pattern,
    directrix,
    widestDiameter(context.pending)
  );
  return distributeOnCandidates(context, inStrokeOrder(positions, directrix));
}
