import { useMemo } from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { TransplantPlacementLayerProps } from '../../../../components/beds/layout/TransplantPlacementLayer';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  PLANTING_TOOLS,
  type BrushCandidatePosition,
  type BrushDirectrix,
  type CursorPreview,
  type PlantingToolMode,
  type PointerHover
} from '../../../../types/PlantInstance/brushSelectionTypes';
import { draggedPlantOf } from './interaction/interactionView';
import type { LayoutInteractionState } from './interaction/layoutInteractionTypes';
import type { LayoutViewSurfaces } from './useLayoutViewSurfaces';

export interface PointGesture {
  readonly bedId: string | null;
  readonly down: (global: Point) => void;
  readonly move: (global: Point) => void;
  readonly up: () => void;
  readonly cancel: () => void;
  readonly hover: (hover: PointerHover | null) => void;
}

export interface CanvasGestureProps {
  readonly toolMode: PlantingToolMode;
  readonly selectedId?: string | null;
  readonly placementPreview: null;
  readonly onBrushPointerDown: (global: Point) => void;
  readonly onBrushPointerMove: (global: Point) => void;
  readonly onBrushPointerUp: () => void;
  readonly onBrushPointerCancel: () => void;
  readonly onPlacementDragOver: () => void;
  readonly onPlacementDrop: () => void;
  readonly onMarqueePointerDown: () => void;
  readonly onMarqueePointerMove: () => void;
  readonly onMarqueePointerUp: () => void;
  readonly cursorPreview: CursorPreview | null;
  readonly onPointerHover: (hover: PointerHover | null) => void;
}

interface UnplacedStrokeProps extends Pick<
  CanvasGestureProps,
  | 'onBrushPointerDown'
  | 'onBrushPointerMove'
  | 'onBrushPointerUp'
  | 'onBrushPointerCancel'
  | 'onPointerHover'
> {
  readonly capturesStroke: boolean;
  readonly brushDirectrix: BrushDirectrix | null;
  readonly brushCandidates: readonly BrushCandidatePosition[];
  readonly isBrushDrawing: boolean;
  readonly brushBedId: string | null;
}

const IGNORE = (): void => undefined;

type CropsByBed = ReadonlyMap<string, readonly CropPlacementItem[]>;

function transplantGesture(surfaces: LayoutViewSurfaces): PointGesture | null {
  const { transplant } = surfaces;
  if (!transplant.isPlacing) return null;
  return {
    bedId: transplant.layer?.bed.id ?? null,
    down: transplant.placingGesture.pointerDown,
    move: transplant.placingGesture.pointerMove,
    up: transplant.placingGesture.pointerUp,
    cancel: transplant.placingGesture.cancel,
    hover: transplant.placingGesture.hover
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
): Omit<CanvasGestureProps, keyof CatalogDropProps> &
  Pick<UnplacedStrokeProps, 'capturesStroke'> {
  return {
    capturesStroke: true,
    toolMode: PLANTING_TOOLS.brush,
    selectedId: gesture.bedId,
    placementPreview: null,
    onBrushPointerDown: gesture.down,
    onBrushPointerMove: gesture.move,
    onBrushPointerUp: gesture.up,
    onBrushPointerCancel: gesture.cancel,
    onMarqueePointerDown: IGNORE,
    onMarqueePointerMove: IGNORE,
    onMarqueePointerUp: IGNORE,
    cursorPreview: null,
    onPointerHover: (next) => {
      clearCursor();
      gesture.hover(next);
    }
  };
}

function unplacedStrokeProps(
  { unplacedStroke }: LayoutViewSurfaces,
  clearCursor: () => void
): UnplacedStrokeProps {
  const { bedId, preview, down, move, up, cancel, hover } = unplacedStroke;
  return {
    capturesStroke: true,
    onBrushPointerDown: down,
    onBrushPointerMove: move,
    onBrushPointerUp: up,
    onBrushPointerCancel: cancel,
    brushDirectrix: preview?.directrix ?? null,
    brushCandidates: preview?.candidates ?? [],
    isBrushDrawing: preview !== null,
    brushBedId: bedId,
    onPointerHover: (next) => {
      clearCursor();
      hover(next);
    }
  };
}

function activeGestureProps(
  surfaces: LayoutViewSurfaces,
  clearCursor: () => void
): Partial<CanvasGestureProps & UnplacedStrokeProps> {
  if (surfaces.unplacedStroke.isActive) {
    return unplacedStrokeProps(surfaces, clearCursor);
  }
  const gesture = transplantGesture(surfaces);
  return gesture ? gestureProps(gesture, clearCursor) : {};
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

export interface LayoutCanvasGestures extends Partial<
  CanvasGestureProps & UnplacedStrokeProps
> {
  readonly cropsByBed: CropsByBed | undefined;
  readonly transplantPlacement: TransplantPlacementLayerProps | null;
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
      transplantPlacement: null
    };
  }
  return {
    ...catalogDropProps(state),
    ...activeGestureProps(surfaces, clearCursor),
    cropsByBed: markedCrops,
    transplantPlacement: transplant?.layer ?? null
  };
}
