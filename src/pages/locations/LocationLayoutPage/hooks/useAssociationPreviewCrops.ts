import { useMemo } from 'react';

import type {
  BrushCandidatePosition,
  GroupMovePreview
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import {
  buildAssociationCropsByBed,
  type BrushPreviewCrops
} from './associationPreviewCrops';
import { buildBrushPreviewCrops } from './layoutBrushPreview';
import type { LayoutPlacementPreview } from './useLayoutPalettePlacement';

export interface UseAssociationPreviewCropsOptions {
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly draggingCropId: string | null;
  readonly palettePreview: LayoutPlacementPreview | null;
  readonly groupMovePreview: GroupMovePreview | null;
  readonly activePlant: PlantListItem | null;
  readonly isBrushDrawing: boolean;
  readonly brushStrokeBedId: string | null;
  readonly brushCandidates: readonly BrushCandidatePosition[];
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
  draggingCropId,
  palettePreview,
  groupMovePreview,
  activePlant,
  isBrushDrawing,
  brushStrokeBedId,
  brushCandidates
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

  const associationCropsByBed = useMemo(
    () =>
      buildAssociationCropsByBed({
        effectiveCropsByBed,
        draggingCropId,
        singlePreview: palettePreview,
        groupMovePreview,
        brushPreviewCrops
      }),
    [
      effectiveCropsByBed,
      draggingCropId,
      palettePreview,
      groupMovePreview,
      brushPreviewCrops
    ]
  );

  return { brushPreviewCrops, associationCropsByBed };
}
