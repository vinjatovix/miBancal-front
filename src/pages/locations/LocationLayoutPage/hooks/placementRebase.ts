import type { DraftPlacement } from '../../../../components/beds/layout/utils/layoutTypes';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import {
  normalizeRotation,
  samePlacement,
  samePosition
} from './placementEquality';
import {
  layoutItemLookup,
  pendingPlacements,
  serverPlacementLookup
} from './useLayoutDraft';
import {
  EDIT_ACTIONS,
  type EditAction,
  type HistoryRebase,
  type PlacementMove
} from './useLayoutEditHistory';

export interface LayoutRebase extends HistoryRebase {
  readonly placements: (
    placements: ReadonlyMap<string, DraftPlacement>
  ) => ReadonlyMap<string, DraftPlacement>;
}

function rebasePlacement(
  placement: DraftPlacement,
  before: DraftPlacement,
  after: DraftPlacement
): DraftPlacement {
  const isOwnPosition = !samePosition(placement.position, before.position);
  const isOwnRotation =
    normalizeRotation(placement.rotation) !==
    normalizeRotation(before.rotation);
  return {
    position: isOwnPosition ? placement.position : after.position,
    rotation: isOwnRotation ? placement.rotation : after.rotation
  };
}

export function layoutRebase(
  before: LocationLayoutResponse,
  after: LocationLayoutResponse
): LayoutRebase {
  const placementBefore = serverPlacementLookup(before);
  const placementAfter = serverPlacementLookup(after);
  const exists = layoutItemLookup(after);

  const rebase = (id: string, placement: DraftPlacement) =>
    rebasePlacement(placement, placementBefore(id), placementAfter(id));

  const effectiveMoves = (
    moves: readonly PlacementMove[]
  ): readonly PlacementMove[] =>
    moves
      .filter(({ id }) => exists(id))
      .map(({ id, from, to }) => ({
        id,
        from: rebase(id, from),
        to: rebase(id, to)
      }))
      .filter(({ from, to }) => !samePlacement(from, to));

  const rebaseAction = (action: EditAction): EditAction | null => {
    switch (action.type) {
      case EDIT_ACTIONS.moveBed: {
        const { bedId: id, from, to } = action;
        const [move] = effectiveMoves([{ id, from, to }]);
        return move ? { ...action, from: move.from, to: move.to } : null;
      }
      case EDIT_ACTIONS.moveGroup: {
        const moves = effectiveMoves(action.moves);
        return moves.length > 0 ? { ...action, moves } : null;
      }
      case EDIT_ACTIONS.placeBed:
        return exists(action.bedId)
          ? { ...action, from: rebase(action.bedId, action.from) }
          : null;
      default:
        return action;
    }
  };

  return {
    placement: rebase,
    action: rebaseAction,
    placements: (placements) =>
      pendingPlacements(
        new Map(
          [...placements].map(([id, placement]) => [id, rebase(id, placement)])
        ),
        after
      )
  };
}
