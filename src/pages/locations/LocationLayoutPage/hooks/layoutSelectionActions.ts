import { t } from '../../../../i18n/core/t';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  GroupBoundingBox,
  GroupMovePreview
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type {
  CropPlacementItem,
  LayoutCreateInput,
  PlantingBed
} from '../../../../types/PlantInstance/plantPlacementTypes';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  findBedAtPoint,
  globalToBedLocal
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import {
  buildGroupMoves,
  computeMarqueeBox,
  evaluateGroupMovement,
  findCropsInMarquee
} from '../../../../components/beds/visualizer/utils/selectionGeometry';
import { expandToHoles } from '../../../../shared/utils/sowingHole/holeSelection';
import { planHoleMove } from './holeGroupMove';
import { computeHoleDuplicates } from './holeDuplicatePlacements';
import { computeDuplicatePlacements } from './layoutDuplicatePlacements';
import { evaluateStoredPlacement } from './layoutPlantingOperations';
import type { CropMoveInput } from './useLayoutPlantingHistory';

export function computeDragDisplacement(
  drag: GroupDragState,
  global: Point
): Coordinates {
  const local = globalToBedLocal(drag.bed, global);
  return {
    x: local.x - drag.startLocal.x,
    y: local.y - drag.startLocal.y
  };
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

export function resolveSelectionBed(
  beds: readonly ResolvedBed[],
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
  selectedCropIds: ReadonlySet<string>
): ResolvedBed | null {
  if (selectedCropIds.size === 0) return null;
  for (const bed of beds) {
    const bedCrops = cropsByBed.get(bed.id) ?? [];
    if (bedCrops.some((crop) => selectedCropIds.has(crop.id))) return bed;
  }
  return null;
}

export function resolveTargetBed(
  beds: readonly ResolvedBed[],
  activeBedId: string | null,
  global: Point
): ResolvedBed | null {
  return activeBedId
    ? (beds.find((b) => b.id === activeBedId) ?? findBedAtPoint(beds, global))
    : findBedAtPoint(beds, global);
}

export function evaluatePointerDownTarget({
  isEnabled,
  shiftKey,
  baseBoundingBox,
  selectionBed,
  beds,
  activeBedId,
  global
}: {
  readonly isEnabled: boolean;
  readonly shiftKey: boolean;
  readonly baseBoundingBox: GroupBoundingBox | null;
  readonly selectionBed: ResolvedBed | null;
  readonly beds: readonly ResolvedBed[];
  readonly activeBedId: string | null;
  readonly global: Point;
}):
  | { readonly kind: 'drag'; readonly drag: GroupDragState }
  | {
      readonly kind: 'marquee';
      readonly bed: ResolvedBed;
      readonly local: Point;
    }
  | { readonly kind: 'clear' }
  | null {
  if (!isEnabled) return null;
  if (!shiftKey && baseBoundingBox && selectionBed) {
    const local = globalToBedLocal(selectionBed, global);
    if (isPointInsideBoundingBox(local, baseBoundingBox)) {
      return { kind: 'drag', drag: { bed: selectionBed, startLocal: local } };
    }
  }
  const targetBed = resolveTargetBed(beds, activeBedId, global);
  if (!targetBed) {
    return shiftKey ? null : { kind: 'clear' };
  }
  const local = globalToBedLocal(targetBed, global);
  return { kind: 'marquee', bed: targetBed, local };
}

export function isPointInsideBoundingBox(
  point: Point,
  box: GroupBoundingBox | null
): boolean {
  if (!box) return false;
  return (
    point.x >= box.minX &&
    point.x <= box.maxX &&
    point.y >= box.minY &&
    point.y <= box.maxY
  );
}

export function offsetBoundingBox(
  box: GroupBoundingBox | null,
  displacement: Coordinates | null
): GroupBoundingBox | null {
  if (!box) return null;
  if (!displacement) return box;
  const { x: dx, y: dy } = displacement;
  return {
    ...box,
    minX: box.minX + dx,
    minY: box.minY + dy,
    maxX: box.maxX + dx,
    maxY: box.maxY + dy,
    center: {
      x: box.center.x + dx,
      y: box.center.y + dy
    }
  };
}

export function buildGroupMovePreview({
  groupDisplacement,
  selectionBed,
  cropsByBed,
  selectedCropIds
}: {
  readonly groupDisplacement: Coordinates | null;
  readonly selectionBed: ResolvedBed | null;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly selectedCropIds: ReadonlySet<string>;
}): GroupMovePreview | null {
  if (!groupDisplacement || !selectionBed) return null;
  const bedCrops = cropsByBed.get(selectionBed.id) ?? [];
  const selectedCrops = bedCrops.filter((crop) => selectedCropIds.has(crop.id));
  if (selectedCrops.length === 0) return null;
  const fixedCrops = bedCrops.filter((crop) => !selectedCropIds.has(crop.id));
  const items = selectedCrops.map((crop) => {
    const local = {
      x: crop.position.x + groupDisplacement.x,
      y: crop.position.y + groupDisplacement.y
    };
    const { hasCollision, isOutOfBounds } = evaluateStoredPlacement(
      selectionBed,
      local,
      crop.vitalRadius,
      fixedCrops
    );
    return {
      id: crop.id,
      local,
      vitalRadius: crop.vitalRadius,
      commonName: crop.commonName,
      hasCollision,
      isOutOfBounds
    };
  });
  return { bedId: selectionBed.id, items };
}

export interface GroupDragState {
  readonly bed: ResolvedBed;
  readonly startLocal: Coordinates;
  readonly cropIds?: ReadonlySet<string>;
}

export interface CommitGroupDragOptions {
  readonly drag: GroupDragState | null;
  readonly displacement: Coordinates | null;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly selectedCropIds: ReadonlySet<string>;
  readonly moveCrops: (moves: readonly CropMoveInput[]) => void;
  readonly moveHole?: (moves: readonly CropMoveInput[]) => void;
  readonly onAnnounceError: (message: string) => void;
}

export function commitGroupDrag({
  drag,
  displacement,
  cropsByBed,
  selectedCropIds,
  moveCrops,
  moveHole,
  onAnnounceError
}: CommitGroupDragOptions): void {
  if (!drag) return;
  if (!displacement || (displacement.x === 0 && displacement.y === 0)) return;

  const bedCrops = cropsByBed.get(drag.bed.id) ?? [];

  if (drag.bed.bedType === 'seedbed') {
    const plan = planHoleMove(
      drag.bed,
      bedCrops,
      selectedCropIds,
      displacement
    );
    if (!plan.isValid) {
      onAnnounceError(t('bed.placement.group_move_conflict'));
      return;
    }
    const hasHole = bedCrops.some((c) => selectedCropIds.has(c.id) && c.holeId);
    if (hasHole && moveHole) {
      moveHole(plan.moves);
    } else {
      moveCrops(plan.moves);
    }
    return;
  }

  const evaluation = evaluateGroupMovement({
    crops: bedCrops,
    selectedCropIds,
    displacementCm: displacement,
    bedDimensions: { width: drag.bed.width, height: drag.bed.height }
  });
  if (!evaluation.isValid) {
    onAnnounceError(t('bed.placement.group_move_conflict'));
    return;
  }
  moveCrops(buildGroupMoves(selectedCropIds, bedCrops, displacement));
}

export function deleteSelectedCropsAction({
  selectedCropIds,
  activeCrops,
  removeCrops,
  clearSelection
}: {
  readonly selectedCropIds: ReadonlySet<string>;
  readonly activeCrops: readonly CropPlacementItem[];
  readonly removeCrops: (ids: readonly string[]) => void;
  readonly clearSelection: () => void;
}): void {
  if (selectedCropIds.size === 0) return;
  const targetCrops = activeCrops.filter((c) => selectedCropIds.has(c.id));
  if (targetCrops.length === 0) return;
  removeCrops(targetCrops.map((c) => c.id));
  clearSelection();
}

export interface DuplicateSelectedCropsOptions {
  readonly selectedCropIds: ReadonlySet<string>;
  readonly activeCrops: readonly CropPlacementItem[];
  readonly beds: readonly PlantingBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly addCrops: (
    placements: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly deletedLotIds?: ReadonlySet<string>;
}

export function duplicateSelectedCropsAction({
  selectedCropIds,
  activeCrops,
  beds,
  cropsByBed,
  addCrops,
  deletedLotIds
}: DuplicateSelectedCropsOptions): readonly string[] {
  if (selectedCropIds.size === 0) return [];
  const targetCrops = activeCrops.filter((c) => selectedCropIds.has(c.id));
  if (targetCrops.length === 0) return [];
  const affectedBeds = new Set(targetCrops.map((c) => c.bedId));
  const newIds: string[] = [];
  for (const bedId of affectedBeds) {
    const bed = beds.find((b) => b.id === bedId);
    if (!bed) continue;
    const bedTargets = targetCrops.filter((c) => c.bedId === bedId);
    const existing = cropsByBed.get(bedId) ?? [];
    const placements: LayoutCreateInput[] = [];

    if (bed.bedType === 'seedbed') {
      const holeTargets = bedTargets.filter((c) => Boolean(c.holeId));
      const looseTargets = bedTargets.filter((c) => !c.holeId);
      if (holeTargets.length > 0) {
        placements.push(
          ...computeHoleDuplicates(holeTargets, bed, existing, deletedLotIds)
        );
      }
      if (looseTargets.length > 0) {
        placements.push(
          ...computeDuplicatePlacements(
            looseTargets,
            bed,
            existing,
            deletedLotIds
          )
        );
      }
    } else {
      placements.push(
        ...computeDuplicatePlacements(bedTargets, bed, existing, deletedLotIds)
      );
    }

    newIds.push(...addCrops(placements));
  }
  return newIds;
}
