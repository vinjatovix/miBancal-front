import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { TransplantGesture } from './transplantDistribution';
import {
  movePlaced,
  placeWithGesture,
  unplaceCrop,
  type TransplantPlacementContext,
  type TransplantPlacementState
} from './transplantPlacementState';
import type { SessionChange } from './interaction/useTransplantStage';

type PlacementChange = (
  state: TransplantPlacementState,
  context: TransplantPlacementContext
) => TransplantPlacementState;

export function transplantPlacementEdits(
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
    place: (gesture: TransplantGesture) =>
      update((state, current) => placeWithGesture(state, current, gesture)),
    dragPlaced: (cropId: string, position: Point) =>
      update((state, current) => movePlaced(state, current, cropId, position)),
    unplace: (cropId: string) =>
      update((state, current) => unplaceCrop(state, current, cropId))
  };
}
