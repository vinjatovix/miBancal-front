import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { SessionChange } from './interaction/useTransplantStage';
import {
  movePlaced,
  placeWithStroke,
  unplaceCrop,
  type TransplantPlacementContext,
  type TransplantPlacementState
} from './transplantPlacementState';
import type { TransplantSession } from './transplantSession';
import type { UnplacedStroke } from './unplacedStrokeDistribution';

type PlacementChange = (
  state: TransplantPlacementState,
  context: TransplantPlacementContext
) => TransplantPlacementState;

export interface PlacedStroke {
  readonly placed: number;
  readonly missing: number;
}

export function transplantPlacementEdits(
  session: TransplantSession | null,
  context: TransplantPlacementContext | null,
  changeSession: (change: SessionChange) => void
) {
  const update = (change: PlacementChange) => {
    if (!context) return;
    changeSession((current) => ({
      ...current,
      placement: change(current.placement, context)
    }));
  };
  return {
    place: (stroke: UnplacedStroke): PlacedStroke | null => {
      if (!session || !context) return null;
      const { placement: previous, pattern } = session;
      const placement = placeWithStroke(previous, context, pattern, stroke);
      changeSession((current) => ({ ...current, placement }));
      return {
        placed: placement.positions.size - previous.positions.size,
        missing: placement.pending.length
      };
    },
    dragPlaced: (cropId: string, position: Point) =>
      update((state, current) => movePlaced(state, current, cropId, position)),
    unplace: (cropId: string) =>
      update((state, current) => unplaceCrop(state, current, cropId))
  };
}
