import type { Dispatch, SetStateAction } from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { TransplantGesture } from './transplantDistribution';
import {
  movePlaced,
  placeWithGesture,
  unplaceCrop,
  type TransplantPlacementContext,
  type TransplantPlacementState
} from './transplantPlacementState';
import type { TransplantSession } from './transplantSession';

type PlacementChange = (
  state: TransplantPlacementState,
  context: TransplantPlacementContext
) => TransplantPlacementState;

export function transplantPlacementEdits(
  context: TransplantPlacementContext | null,
  setSession: Dispatch<SetStateAction<TransplantSession | null>>
) {
  const update = (change: PlacementChange) => {
    if (!context) return;
    setSession((current) =>
      current
        ? { ...current, placement: change(current.placement, context) }
        : current
    );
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
