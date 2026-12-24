import { useMemo } from 'react';

import type {
  BrushCandidatePosition,
  CursorPreview,
  GroupMovePreview
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import {
  buildAssociationCropsByBed,
  type BrushPreviewCrops
} from './associationPreviewCrops';
import {
  buildBrushPreviewCrops,
  buildCursorPreviewCrops
} from './layoutBrushPreview';

export interface UseAssociationPreviewCropsOptions {
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly groupMovePreview: GroupMovePreview | null;
  readonly activePlant: PlantListItem | null;
  readonly isBrushDrawing: boolean;
  readonly brushStrokeBedId: string | null;
  readonly brushCandidates: readonly BrushCandidatePosition[];
  readonly cursorPreview: CursorPreview | null;
}

export interface UseAssociationPreviewCropsReturn {
  readonly brushPreviewCrops: BrushPreviewCrops | null;
  readonly associationCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
}

export function useAssociationPreviewCrops({
  effectiveCropsByBed,
  groupMovePreview,
  activePlant,
  isBrushDrawing,
  brushStrokeBedId,
  brushCandidates,
  cursorPreview
}: UseAssociationPreviewCropsOptions): UseAssociationPreviewCropsReturn {
  const brushPreviewCrops = useMemo(
    () =>
      buildBrushPreviewCrops({
        isDrawing: isBrushDrawing,
        strokeBedId: brushStrokeBedId,
        candidates: brushCandidates,
        activePlant
      }),
    [isBrushDrawing, brushStrokeBedId, brushCandidates, activePlant]
  );

  const cursorPreviewCrops = useMemo(
    () => buildCursorPreviewCrops(cursorPreview, activePlant),
    [cursorPreview, activePlant]
  );

  const associationCropsByBed = useMemo(
    () =>
      buildAssociationCropsByBed({
        effectiveCropsByBed,
        groupMovePreview,
        brushPreviewCrops: brushPreviewCrops ?? cursorPreviewCrops
      }),
    [
      effectiveCropsByBed,
      groupMovePreview,
      brushPreviewCrops,
      cursorPreviewCrops
    ]
  );

  return { brushPreviewCrops, associationCropsByBed };
}
