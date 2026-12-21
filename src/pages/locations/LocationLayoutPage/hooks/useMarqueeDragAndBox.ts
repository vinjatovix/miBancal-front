import { useCallback, useRef, useState } from 'react';
import type React from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { globalToBedLocal } from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { GroupBoundingBox } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { CropMoveInput } from './useLayoutPlantingHistory';
import { expandToHoles } from '../../../../shared/utils/sowingHole/holeSelection';
import {
  commitGroupDrag,
  computeDragDisplacement,
  computeMarqueeSelectedIds,
  evaluatePointerDownTarget,
  type GroupDragState
} from './layoutSelectionActions';

export interface UseMarqueeDragAndBoxParams {
  readonly isEnabled: boolean;
  readonly beds: readonly ResolvedBed[];
  readonly bedsById: ReadonlyMap<string, ResolvedBed>;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly activeBedId: string | null;
  readonly baseBoundingBox: GroupBoundingBox | null;
  readonly selectionBed: ResolvedBed | null;
  readonly selectedCropIds: ReadonlySet<string>;
  readonly setSelectedCropIds: React.Dispatch<
    React.SetStateAction<ReadonlySet<string>>
  >;
  readonly moveCrops: (moves: readonly CropMoveInput[]) => void;
  readonly moveHole?: (moves: readonly CropMoveInput[]) => void;
  readonly onAnnounceError: (message: string) => void;
  readonly onClearSelection: () => void;
}

export function useMarqueeDragAndBox({
  isEnabled,
  beds,
  bedsById,
  cropsByBed,
  activeBedId,
  baseBoundingBox,
  selectionBed,
  selectedCropIds,
  setSelectedCropIds,
  moveCrops,
  moveHole,
  onAnnounceError,
  onClearSelection
}: UseMarqueeDragAndBoxParams) {
  const [isMarqueeActive, setIsMarqueeActive] = useState(false);
  const [marqueeBed, setMarqueeBed] = useState<ResolvedBed | null>(null);
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  const [currentPoint, setCurrentPoint] = useState<Point | null>(null);
  const [groupDisplacement, setGroupDisplacement] =
    useState<Coordinates | null>(null);
  const [pressedDrag, setPressedDrag] = useState<GroupDragState | null>(null);
  const groupDragRef = useRef<GroupDragState | null>(null);

  const resetDragAndMarquee = useCallback(() => {
    setIsMarqueeActive(false);
    setMarqueeBed(null);
    setStartPoint(null);
    setCurrentPoint(null);
    groupDragRef.current = null;
    setPressedDrag(null);
    setGroupDisplacement(null);
  }, []);

  const startPressedDrag = useCallback(
    (global: Point, cropId: string): boolean => {
      if (selectedCropIds.has(cropId)) return false;
      const bed = beds.find((candidate) =>
        cropsByBed.get(candidate.id)?.some((crop) => crop.id === cropId)
      );
      if (!bed) return false;
      const drag: GroupDragState = {
        bed,
        startLocal: globalToBedLocal(bed, global),
        cropIds: expandToHoles([cropId], cropsByBed.get(bed.id) ?? [], bedsById)
      };
      groupDragRef.current = drag;
      setPressedDrag(drag);
      setGroupDisplacement({ x: 0, y: 0 });
      return true;
    },
    [beds, bedsById, cropsByBed, selectedCropIds]
  );

  const handlePointerDown = useCallback(
    (global: Point, shiftKey = false, pressedCropId: string | null = null) => {
      const pressesCrop = isEnabled && !shiftKey && pressedCropId !== null;
      if (pressesCrop && startPressedDrag(global, pressedCropId)) return;
      const target = evaluatePointerDownTarget({
        isEnabled,
        shiftKey,
        baseBoundingBox,
        selectionBed,
        beds,
        activeBedId,
        global
      });
      if (!target) return;
      if (target.kind === 'drag') {
        groupDragRef.current = target.drag;
        setGroupDisplacement({ x: 0, y: 0 });
      } else if (target.kind === 'clear') {
        onClearSelection();
      } else {
        setMarqueeBed(target.bed);
        setStartPoint(target.local);
        setCurrentPoint(target.local);
        setIsMarqueeActive(true);
        if (!shiftKey) setSelectedCropIds(new Set());
      }
    },
    [
      isEnabled,
      baseBoundingBox,
      selectionBed,
      beds,
      activeBedId,
      onClearSelection,
      setSelectedCropIds,
      startPressedDrag
    ]
  );

  const handlePointerMove = useCallback(
    (global: Point, shiftKey = false) => {
      if (groupDragRef.current) {
        setGroupDisplacement(
          computeDragDisplacement(groupDragRef.current, global)
        );
        return;
      }
      if (!isMarqueeActive || !marqueeBed || !startPoint) return;
      const local = globalToBedLocal(marqueeBed, global);
      setCurrentPoint(local);

      setSelectedCropIds((prev) =>
        computeMarqueeSelectedIds({
          startPoint,
          currentPoint: local,
          marqueeBed,
          cropsByBed,
          bedsById,
          prevSelectedIds: prev,
          shiftKey
        })
      );
    },
    [
      isMarqueeActive,
      marqueeBed,
      startPoint,
      cropsByBed,
      bedsById,
      setSelectedCropIds
    ]
  );

  const handlePointerUp = useCallback(() => {
    const drag = groupDragRef.current;
    if (drag) {
      groupDragRef.current = null;
      const displacement = groupDisplacement;
      setGroupDisplacement(null);
      setPressedDrag(null);
      const hasMoved = Boolean(displacement?.x || displacement?.y);
      if (drag.cropIds && hasMoved) setSelectedCropIds(drag.cropIds);
      commitGroupDrag({
        drag,
        displacement,
        cropsByBed,
        selectedCropIds: drag.cropIds ?? selectedCropIds,
        moveCrops,
        moveHole,
        onAnnounceError
      });
      return;
    }
    setIsMarqueeActive(false);
    setMarqueeBed(null);
    setStartPoint(null);
    setCurrentPoint(null);
  }, [
    groupDisplacement,
    cropsByBed,
    selectedCropIds,
    moveCrops,
    moveHole,
    onAnnounceError,
    setSelectedCropIds
  ]);

  return {
    pressedDrag,
    isMarqueeActive,
    marqueeBed,
    startPoint,
    currentPoint,
    groupDisplacement,
    resetDragAndMarquee,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp
  };
}
