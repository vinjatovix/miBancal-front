import { useMemo } from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { TransplantPlacementLayerProps } from '../../../../components/beds/layout/TransplantPlacementLayer';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  PLANTING_TOOLS,
  type CursorPreview,
  type PlantingToolMode,
  type PointerHover
} from '../../../../types/PlantInstance/brushSelectionTypes';
import { draggedPlantOf } from './interaction/interactionView';
import type { LayoutInteractionState } from './interaction/layoutInteractionTypes';
import type { LayoutPlacementPreview } from './useLayoutPalettePlacement';
import type { LayoutViewSurfaces } from './useLayoutViewSurfaces';

export interface PointGesture {
  readonly bedId: string | null;
  readonly preview: LayoutPlacementPreview | null;
  readonly down: (global: Point) => void;
  readonly move: (global: Point) => void;
  readonly up: () => void;
}

export interface CanvasGestureProps {
  readonly toolMode: PlantingToolMode;
  readonly selectedId?: string | null;
  readonly placementPreview: LayoutPlacementPreview | null;
  readonly onBrushPointerDown: (global: Point) => void;
  readonly onBrushPointerMove: (global: Point) => void;
  readonly onBrushPointerUp: () => void;
  readonly onBrushPointerCancel: () => void;
  readonly onCropSelect: () => void;
  readonly onCropDragStart: (
    cropId: string,
    bedId: string,
    pointerType: string,
    start: Point
  ) => void;
  readonly onCropDragMove: (global: Point) => void;
  readonly onCropDragEnd: () => void;
  readonly onPlacementTap: () => void;
  readonly onPlacementDragOver: () => void;
  readonly onPlacementDrop: () => void;
  readonly onMarqueePointerDown: () => void;
  readonly onMarqueePointerMove: () => void;
  readonly onMarqueePointerUp: () => void;
  readonly cursorPreview: CursorPreview | null;
  readonly onPointerHover: (hover: PointerHover | null) => void;
}

const IGNORE = (): void => undefined;

type CropsByBed = ReadonlyMap<string, readonly CropPlacementItem[]>;

function unplacedGesture(surfaces: LayoutViewSurfaces): PointGesture | null {
  const { unplaced } = surfaces;
  if (!unplaced.isPlacing) return null;
  return {
    bedId: unplaced.activeBedId,
    preview: unplaced.preview,
    down: unplaced.hover,
    move: unplaced.hover,
    up: unplaced.release
  };
}

function transplantGesture(surfaces: LayoutViewSurfaces): PointGesture | null {
  const { transplant } = surfaces;
  if (!transplant.isPlacing) return null;
  return {
    bedId: transplant.layer?.bed.id ?? null,
    preview: null,
    down: transplant.placingGesture.pointerDown,
    move: transplant.placingGesture.pointerMove,
    up: transplant.placingGesture.pointerUp
  };
}

type CatalogDropProps = Pick<
  CanvasGestureProps,
  'onPlacementDragOver' | 'onPlacementDrop'
>;

const NO_CATALOG_DROP: CatalogDropProps = {
  onPlacementDragOver: IGNORE,
  onPlacementDrop: IGNORE
};

function catalogDropProps(
  state: LayoutInteractionState | undefined
): Partial<CatalogDropProps> {
  return state && !draggedPlantOf(state) ? NO_CATALOG_DROP : {};
}

function gestureProps(
  gesture: PointGesture,
  clearCursor: () => void
): Omit<CanvasGestureProps, keyof CatalogDropProps> {
  return {
    toolMode: PLANTING_TOOLS.brush,
    selectedId: gesture.bedId,
    placementPreview: gesture.preview,
    onBrushPointerDown: gesture.down,
    onBrushPointerMove: gesture.move,
    onBrushPointerUp: gesture.up,
    onBrushPointerCancel: IGNORE,
    onCropSelect: IGNORE,
    onCropDragStart: (_cropId, _bedId, _pointerType, start) =>
      gesture.down(start),
    onCropDragMove: gesture.move,
    onCropDragEnd: gesture.up,
    onPlacementTap: IGNORE,
    onMarqueePointerDown: IGNORE,
    onMarqueePointerMove: IGNORE,
    onMarqueePointerUp: IGNORE,
    cursorPreview: null,
    onPointerHover: () => clearCursor()
  };
}

function markTransplantSources(
  cropsByBed: CropsByBed,
  sourceIds: ReadonlySet<string>
): CropsByBed {
  return new Map(
    [...cropsByBed].map(([bedId, crops]) => [
      bedId,
      crops.map((crop) =>
        sourceIds.has(crop.id) ? { ...crop, isTransplantSource: true } : crop
      )
    ])
  );
}

export interface LayoutCanvasGestures extends Partial<CanvasGestureProps> {
  readonly cropsByBed: CropsByBed | undefined;
  readonly transplantPlacement: TransplantPlacementLayerProps | null;
  readonly isTransplantPlacing: boolean;
}

export function useLayoutCanvasGestures(
  surfaces: LayoutViewSurfaces | undefined,
  cropsByBed: CropsByBed | undefined,
  clearCursor: () => void,
  state?: LayoutInteractionState
): LayoutCanvasGestures {
  const transplant = surfaces?.transplant;
  const isPlacing = transplant?.isPlacing ?? false;
  const items = transplant?.draft?.plan.items;
  const markedCrops = useMemo(() => {
    if (!isPlacing || !items || !cropsByBed) return cropsByBed;
    return markTransplantSources(
      cropsByBed,
      new Set(items.map((crop) => crop.id))
    );
  }, [cropsByBed, isPlacing, items]);
  if (!surfaces) {
    return {
      ...catalogDropProps(state),
      cropsByBed,
      transplantPlacement: null,
      isTransplantPlacing: false
    };
  }
  const gesture = transplantGesture(surfaces) ?? unplacedGesture(surfaces);
  return {
    ...catalogDropProps(state),
    ...(gesture ? gestureProps(gesture, clearCursor) : {}),
    cropsByBed: markedCrops,
    transplantPlacement: transplant?.layer ?? null,
    isTransplantPlacing: isPlacing
  };
}
