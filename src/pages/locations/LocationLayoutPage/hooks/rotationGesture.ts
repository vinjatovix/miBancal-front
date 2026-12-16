import type {
  DraftPlacement,
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../../components/beds/layout/utils/layoutTypes';
import { capturedBeds } from '../../../../shared/utils/greenhouse/carryBeds';
import { samePlacement } from './placementEquality';
import type { PlacementEntry } from './useLayoutDraft';

export interface RotationGesture {
  readonly greenhouseId: string;
  readonly bedIds: ReadonlySet<string>;
  readonly layout: ReadonlyMap<string, DraftPlacement>;
}

type Placed = Pick<ResolvedBed, 'id' | 'position' | 'rotation'>;

function placementsOf(
  beds: readonly Placed[],
  greenhouses: readonly Placed[]
): Map<string, DraftPlacement> {
  return new Map(
    [...beds, ...greenhouses].map(({ id, position, rotation }) => [
      id,
      { position, rotation }
    ])
  );
}

function continuesGesture(
  gesture: RotationGesture | null,
  greenhouseId: string,
  beds: readonly ResolvedBed[],
  greenhouses: readonly ResolvedGreenhouse[]
): gesture is RotationGesture {
  if (gesture?.greenhouseId !== greenhouseId) return false;
  const current = placementsOf(beds, greenhouses);
  if (current.size !== gesture.layout.size) return false;
  return [...current].every(([id, placement]) => {
    const expected = gesture.layout.get(id);
    return expected !== undefined && samePlacement(expected, placement);
  });
}

export function bedsToTurn(
  gesture: RotationGesture | null,
  greenhouse: ResolvedGreenhouse,
  beds: readonly ResolvedBed[],
  greenhouses: readonly ResolvedGreenhouse[]
): readonly ResolvedBed[] {
  return continuesGesture(gesture, greenhouse.id, beds, greenhouses)
    ? beds.filter((bed) => gesture.bedIds.has(bed.id))
    : capturedBeds(greenhouse, beds);
}

export function gestureAfterTurn(
  greenhouseId: string,
  carried: readonly ResolvedBed[],
  beds: readonly ResolvedBed[],
  greenhouses: readonly ResolvedGreenhouse[],
  turned: readonly PlacementEntry[]
): RotationGesture {
  const layout = placementsOf(beds, greenhouses);
  for (const { id, placement } of turned) layout.set(id, placement);
  return {
    greenhouseId,
    bedIds: new Set(carried.map((bed) => bed.id)),
    layout
  };
}
