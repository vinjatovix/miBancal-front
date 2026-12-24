import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import { calculateDirectrix } from '../../../../components/beds/visualizer/utils/brushGeometry';
import { brushPatternPositions } from '../../../../components/beds/visualizer/utils/brushPatternPositions';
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
  distributeTransplant,
  TRANSPLANT_CONFLICTS,
  type DistributionContext,
  type TransplantDistribution
} from './transplantDistribution';
import type { TransplantPlacementContext } from './transplantPlacementState';
import { toGesture } from './useTransplantPlacingGesture';

const SAME_ADVANCE_TOLERANCE_CM = 0.001;

export interface UnplacedStroke {
  readonly start: Point;
  readonly current: Point;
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
  { start, current }: UnplacedStroke
): TransplantDistribution {
  const { destinationCrops, pending } = context;
  if (isOnCropMark(current, destinationCrops)) {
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
  const gesture = toGesture({ from: start, to: current });
  return distributeTransplant({ ...context, gesture });
}

export function distributeUnplacedStroke(
  { bed, destinationCrops, items }: TransplantPlacementContext,
  pattern: BrushPatternType,
  stroke: UnplacedStroke
): TransplantDistribution {
  const { start, current } = stroke;
  const context = { bed, destinationCrops, placed: [], pending: items };
  if (bed.bedType === SEEDBED_TYPE) {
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
    widestDiameter(items)
  );
  return distributeOnCandidates(context, inStrokeOrder(positions, directrix));
}
