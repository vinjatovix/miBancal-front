import type { TransplantPlacementLayerProps } from '../../../../components/beds/layout/TransplantPlacementLayer';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import { calculateDirectrix } from '../../../../components/beds/visualizer/utils/brushGeometry';
import { strokeCandidates } from './strokeCandidates';
import { distributePending, pendingItems } from './transplantPlacementState';
import type {
  ResolvedPlacementContext,
  TransplantSession
} from './transplantSession';
import type { UnplacedStroke } from './unplacedStrokeDistribution';

export interface TransplantDrag {
  readonly cropId: string;
  readonly position: Point;
}

function previewCandidates(
  { placement, pattern }: TransplantSession,
  context: ResolvedPlacementContext,
  stroke: UnplacedStroke
): TransplantPlacementLayerProps['candidates'] {
  return strokeCandidates(
    pendingItems(context, placement),
    distributePending(placement, context, pattern, stroke)
  );
}

function failurePositions(
  session: TransplantSession,
  context: ResolvedPlacementContext
): readonly Point[] {
  const mark = session.failureMark;
  if (!mark) return [];
  const planned = mark.cropIds.flatMap((id) => {
    const position = session.placement.positions.get(id);
    return position ? [position] : [];
  });
  const colliding = context.destinationCrops.find(
    (crop) => crop.id === mark.collidingCropId
  );
  return colliding ? [...planned, colliding.position] : planned;
}

export function buildTransplantLayer(
  session: TransplantSession | null,
  context: ResolvedPlacementContext | null,
  stroke: UnplacedStroke | null,
  drag: TransplantDrag | null
): TransplantPlacementLayerProps | null {
  if (!session || !context) return null;
  const { positions, conflicts } = session.placement;
  const placed = context.items.flatMap((crop) => {
    const stored = positions.get(crop.id);
    if (!stored) return [];
    const position = drag?.cropId === crop.id ? drag.position : stored;
    const hasConflict = conflicts.has(crop.id);
    return [
      { id: crop.id, position, vitalRadius: crop.vitalRadius, hasConflict }
    ];
  });
  return {
    bed: context.bed,
    placed,
    directrix: stroke ? calculateDirectrix(stroke.start, stroke.current) : null,
    candidates: stroke ? previewCandidates(session, context, stroke) : [],
    markedPositions: failurePositions(session, context)
  };
}
