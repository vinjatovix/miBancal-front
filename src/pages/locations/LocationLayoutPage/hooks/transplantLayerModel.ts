import type { TransplantPlacementLayerProps } from '../../../../components/beds/layout/TransplantPlacementLayer';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { BrushDirectrix } from '../../../../types/PlantInstance/brushSelectionTypes';
import {
  distributeTransplant,
  TRANSPLANT_GESTURES,
  type TransplantGesture
} from './transplantDistribution';
import { placedItems } from './transplantPlacementState';
import type {
  ResolvedPlacementContext,
  TransplantSession
} from './transplantSession';

export interface TransplantDrag {
  readonly cropId: string;
  readonly position: Point;
}

function directrixFor(gesture: TransplantGesture): BrushDirectrix {
  const start =
    gesture.kind === TRANSPLANT_GESTURES.point ? gesture.at : gesture.from;
  const end =
    gesture.kind === TRANSPLANT_GESTURES.point ? gesture.at : gesture.to;
  const lengthCm = Math.hypot(end.x - start.x, end.y - start.y);
  const unitVector =
    lengthCm === 0
      ? { x: 1, y: 0 }
      : { x: (end.x - start.x) / lengthCm, y: (end.y - start.y) / lengthCm };
  return {
    start,
    end,
    lengthCm,
    unitVector,
    normalVector: { x: -unitVector.y, y: unitVector.x }
  };
}

function previewCandidates(
  session: TransplantSession,
  context: ResolvedPlacementContext,
  gesture: TransplantGesture
): TransplantPlacementLayerProps['candidates'] {
  const pendingIds = new Set(session.placement.pending);
  const pending = context.items.filter((crop) => pendingIds.has(crop.id));
  const distribution = distributeTransplant({
    bed: context.bed,
    destinationCrops: context.destinationCrops,
    placed: placedItems(context, session.placement.positions),
    pending,
    gesture
  });
  return pending.flatMap((crop, itemIndex) => {
    const position = distribution.positions.get(crop.id);
    return position
      ? [
          {
            position,
            vitalRadius: crop.vitalRadius,
            isValid: true,
            rowIndex: 0,
            itemIndex
          }
        ]
      : [];
  });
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
  gesture: TransplantGesture | null,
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
    directrix: gesture ? directrixFor(gesture) : null,
    candidates: gesture ? previewCandidates(session, context, gesture) : [],
    markedPositions: failurePositions(session, context)
  };
}
