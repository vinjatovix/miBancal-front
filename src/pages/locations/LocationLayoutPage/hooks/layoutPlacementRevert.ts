import type { DraftPlacement } from '../../../../components/beds/layout/utils/layoutTypes';
import type { PlacementEntry } from './useLayoutDraft';
import {
  UNCHANGED_PLACEMENT,
  type EditAction,
  type PlacementMove,
  type RebasePlacement,
  type RedoHandler
} from './useLayoutEditHistory';

export interface PlacementRevertOps {
  readonly placeMany: (entries: readonly PlacementEntry[]) => void;
  readonly current: (id: string) => DraftPlacement;
}

function placementMoves(
  action: EditAction,
  current: (id: string) => DraftPlacement
): readonly PlacementMove[] | null {
  if (action.type === 'move-group') return action.moves;
  if (action.type !== 'move-bed' && action.type !== 'place-bed') return null;
  return [{ id: action.bedId, from: action.from, to: current(action.bedId) }];
}

function entries(
  moves: readonly PlacementMove[],
  side: 'from' | 'to',
  rebase: RebasePlacement = UNCHANGED_PLACEMENT
): readonly PlacementEntry[] {
  return moves.map((move) => ({
    id: move.id,
    placement: rebase(move.id, move[side])
  }));
}

export function revertPlacementAction(
  action: EditAction,
  ops: PlacementRevertOps
): RedoHandler | void {
  const moves = placementMoves(action, ops.current);
  if (!moves) return undefined;
  ops.placeMany(entries(moves, 'from'));
  return (rebase) => ops.placeMany(entries(moves, 'to', rebase));
}
