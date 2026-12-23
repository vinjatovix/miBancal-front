import type {
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { BedPosition } from '../../../../types/Location/LocationLayout';
import { samePlacement } from './placementEquality';
import type { PlacementEntry } from './useLayoutDraft';
import type { PlacementMove } from './useLayoutEditHistory';

function entryOf(
  item: { readonly id: string; readonly rotation: number },
  position: BedPosition | null
): PlacementEntry {
  return { id: item.id, placement: { position, rotation: item.rotation } };
}

export function entriesOf(
  greenhouse: ResolvedGreenhouse,
  carried: readonly ResolvedBed[]
): readonly PlacementEntry[] {
  return [greenhouse, ...carried].map((item) => entryOf(item, item.position));
}

export function toMoves(
  from: readonly PlacementEntry[],
  to: readonly PlacementEntry[]
): readonly PlacementMove[] {
  return from.map((entry, index) => ({
    id: entry.id,
    from: entry.placement,
    to: (to[index] ?? entry).placement
  }));
}

export function hasMoved(moves: readonly PlacementMove[]): boolean {
  return moves.some(({ from, to }) => !samePlacement(from, to));
}
