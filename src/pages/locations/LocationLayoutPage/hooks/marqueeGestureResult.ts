import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  computeMarqueeBox,
  findCropsInMarquee
} from '../../../../components/beds/visualizer/utils/selectionGeometry';
import { expandToHoles } from '../../../../shared/utils/sowingHole/holeSelection';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  SOWING_GESTURES,
  type GroupDragGesture,
  type MarqueeGesture,
  type SowingGesture
} from './interaction/gestureTypes';

export function marqueeOf(
  gesture: SowingGesture | null
): MarqueeGesture | null {
  return gesture?.kind === SOWING_GESTURES.marquee ? gesture : null;
}

export function groupDragOf(
  gesture: SowingGesture | null
): GroupDragGesture | null {
  return gesture?.kind === SOWING_GESTURES.groupDrag ? gesture : null;
}

function selectionAfterDrag(
  drag: GroupDragGesture | null
): ReadonlySet<string> | null {
  if (!drag) return null;
  const { displacement, cropIds } = drag;
  return displacement.x !== 0 || displacement.y !== 0 ? cropIds : null;
}

export function requestedSelection(
  gesture: SowingGesture | null,
  selectedIds: ReadonlySet<string>
): ReadonlySet<string> | null {
  return marqueeOf(gesture)
    ? selectedIds
    : selectionAfterDrag(groupDragOf(gesture));
}

export function computeMarqueeSelectedIds({
  startPoint,
  currentPoint,
  marqueeBed,
  cropsByBed,
  bedsById,
  prevSelectedIds,
  shiftKey
}: {
  readonly startPoint: Point;
  readonly currentPoint: Point;
  readonly marqueeBed: ResolvedBed;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly bedsById: ReadonlyMap<string, { readonly bedType?: string }>;
  readonly prevSelectedIds: ReadonlySet<string>;
  readonly shiftKey: boolean;
}): Set<string> {
  const box = computeMarqueeBox(startPoint, currentPoint);
  const bedCrops = cropsByBed.get(marqueeBed.id) ?? [];
  const foundIds = findCropsInMarquee(bedCrops, box);
  const expandedIds = expandToHoles(foundIds, bedCrops, bedsById);
  const next = shiftKey ? new Set(prevSelectedIds) : new Set<string>();
  for (const id of expandedIds) next.add(id);
  return next;
}
