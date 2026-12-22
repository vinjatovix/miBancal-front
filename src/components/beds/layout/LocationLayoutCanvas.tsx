import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type JSX,
  type KeyboardEvent,
  type PointerEvent
} from 'react';

import LayoutSelectionActionsMenu from './LayoutSelectionActionsMenu';
import type { BedAction } from './bedActionItems';
import { selectionMenu } from './utils/layoutSelectionMenu';
import LayoutBedDimensions from './LayoutBedDimensions';
import LayoutBedCardinalEdgeLabels from './LayoutBedCardinalEdgeLabels';
import LocationCropsLayer from './LocationCropsLayer';
import LocationPlacementLayer, {
  type LocationPlacementPreview
} from './LocationPlacementLayer';
import LocationCursorPreviewLayer from './LocationCursorPreviewLayer';
import { useCanvasPointerHover } from './hooks/useCanvasPointerHover';
import { readDraggedPlantId } from '../visualizer/placementDnd';
import {
  findBedAtPoint,
  globalToBedLocal
} from './utils/plantPlacementGeometry';
import { resolveCropAtPoint } from './utils/touchSelection';
import {
  clientPointToGlobal,
  layoutMaxZoom,
  viewBoxPixelScale
} from './utils/layoutScreenProjection';
import {
  calculateNetAzimuth,
  getBedEdgeCardinals
} from './utils/cardinalGeometry';
import BedGridLayers from '../visualizer/BedGridLayers';
import type { BedViewportState } from '../visualizer/hooks/useBedViewport';
import type { ActiveGridLayers } from '../visualizer/utils/bedGridConfig';
import {
  bedCenter,
  effectiveRotation
} from '../../../shared/utils/bedShape/bedShapeGeometry';
import LayoutBedShape from './LayoutBedShape';
import TransplantPlacementLayer, {
  type TransplantPlacementLayerProps
} from './TransplantPlacementLayer';
import LayoutGreenhouseLayer, {
  type GreenhouseLayerHandlers
} from './LayoutGreenhouseLayer';
import {
  canRotateBed,
  layoutBedLabel,
  layoutBedTransform
} from './utils/layoutBedPresentation';
import {
  pixelToCm,
  type BoundingBox,
  type Point
} from './utils/layoutGeometry';
import { GRID_SPACING_CM } from './utils/snapConfig';
import { moveThresholdForPointerType } from './utils/pointerThreshold';
import type {
  LayoutMode,
  ResolvedBed,
  ResolvedGreenhouse
} from './utils/layoutTypes';
import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';
import type {
  BrushCandidatePosition,
  BrushDirectrix,
  CursorPreview,
  GroupBoundingBox,
  GroupMovePreview,
  MarqueeBox,
  PlantingToolMode,
  PointerHover
} from '../../../types/PlantInstance/brushSelectionTypes';
import LocationAssociationsLayer from '../associations/LocationAssociationsLayer';
import type {
  ActiveAssociationLink,
  AssociationFilterMode
} from '../associations/types/cropAssociationTypes';

import './locationLayoutCanvas.css';

export interface LocationLayoutCanvasProps {
  readonly beds: readonly ResolvedBed[];
  readonly greenhouses?: readonly ResolvedGreenhouse[];
  readonly conflictingGreenhouseIds?: readonly string[];
  readonly selectedGreenhouseId?: string | null;
  readonly greenhouseHandlers?: GreenhouseLayerHandlers;
  readonly onSurfaceTap?: (global: Point) => void;
  readonly greenhouseActions?: readonly BedAction[];
  readonly overlappingBedIds?: readonly string[];
  readonly viewBox: string;
  readonly label: string;
  readonly mode: LayoutMode;
  readonly selectedId?: string | null;
  readonly viewport: BedViewportState;
  readonly gridLayers?: ActiveGridLayers | null;
  readonly showNames?: boolean;
  readonly showDimensions?: boolean;
  readonly northAngle?: number | null;
  readonly showCardinalOrientation?: boolean;
  readonly floorWidth?: number | null;
  readonly floorHeight?: number | null;
  readonly cropsByBed?: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly unplacedCountByBed?: ReadonlyMap<string, number>;
  readonly transplantPlacement?: TransplantPlacementLayerProps | null;
  readonly showPlants?: boolean;
  readonly associationLinks?: readonly ActiveAssociationLink[];
  readonly associationFilterMode?: AssociationFilterMode;
  readonly showAssociations?: boolean;
  readonly onSelectAssociationLink?: (link: ActiveAssociationLink) => void;
  readonly onInspectCrop?: (cropId: string) => void;
  readonly placementPreview?: LocationPlacementPreview | null;
  readonly selectedCropId?: string | null;
  readonly selectedCropIds?: ReadonlySet<string>;
  readonly toolMode?: PlantingToolMode;
  readonly isSowing?: boolean;
  readonly isPlacingCrops?: boolean;
  readonly brushDirectrix?: BrushDirectrix | null;
  readonly brushCandidates?: readonly BrushCandidatePosition[];
  readonly isBrushDrawing?: boolean;
  readonly brushBedId?: string | null;
  readonly boundingBox?: GroupBoundingBox | null;
  readonly boundingBoxBedId?: string | null;
  readonly marqueeBox?: MarqueeBox | null;
  readonly marqueeBedId?: string | null;
  readonly groupMovePreview?: GroupMovePreview | null;
  readonly onPointerHover?: (hover: PointerHover | null) => void;
  readonly cursorPreview?: CursorPreview | null;
  readonly onSelectBed?: (id: string) => void;
  readonly onDeselect?: () => void;
  readonly onBedMove?: (id: string, deltaCmX: number, deltaCmY: number) => void;
  readonly onBedDragStart?: (id: string, pointerType: string) => void;
  readonly onBedDragMove?: (deltaCmX: number, deltaCmY: number) => void;
  readonly onBedDragEnd?: () => void;
  readonly onBedRotate?: (id: string, deltaDegrees: number) => void;
  readonly onPlacementDragOver?: (global: Point) => void;
  readonly onPlacementDragLeave?: () => void;
  readonly onPlacementDrop?: (global: Point, plantId: string) => void;
  readonly onPlacementTap?: (global: Point) => void;
  readonly onCropSelect?: (cropId: string) => void;
  readonly onCropClick?: (
    event: React.MouseEvent,
    cropId: string,
    bedId: string
  ) => void;
  readonly onCropDragStart?: (
    cropId: string,
    bedId: string,
    pointerType: string,
    start: Point
  ) => void;
  readonly onCropDragMove?: (global: Point) => void;
  readonly onCropDragEnd?: (global: Point | null) => void;
  readonly onBrushPointerDown?: (global: Point) => void;
  readonly onBrushPointerMove?: (global: Point) => void;
  readonly onBrushPointerUp?: () => void;
  readonly onBrushPointerCancel?: () => void;
  readonly onMarqueePointerDown?: (
    global: Point,
    shiftKey: boolean,
    pressedCropId: string | null
  ) => void;
  readonly onMarqueePointerMove?: (global: Point, shiftKey: boolean) => void;
  readonly onMarqueePointerUp?: () => void;
  readonly onBedUnplace?: () => void;
  readonly onBedEdit?: () => void;
  readonly onBedDelete?: () => void;
  readonly onBedViewAnomalies?: () => void;
  readonly onBedDuplicate?: () => void;
  readonly bedDuplicateDisabledReason?: string;
  readonly bedActionsDisabled?: boolean;
  readonly isMobile?: boolean;
}

const FINE_STEP_CM = 5;
const COARSE_STEP_CM = 25;
const ROTATE_STEP_DEGREES = 1;
const FLOOR_DOT_PATTERN_ID = 'location-layout-floor-dots';

function viewBoxBounds(viewBox: string): BoundingBox | null {
  const [x, y, width, height] = viewBox.split(/\s+/).map(Number);
  if ([x, y, width, height].some((value) => !Number.isFinite(value))) {
    return null;
  }
  return { minX: x, minY: y, maxX: x + width, maxY: y + height };
}

function viewBoxCenter(viewBox: string): Point {
  const bounds = viewBoxBounds(viewBox);
  if (!bounds) return { x: 0, y: 0 };
  return {
    x: (bounds.minX + bounds.maxX) / 2,
    y: (bounds.minY + bounds.maxY) / 2
  };
}

function floorBounds(
  viewBox: string,
  floorWidth: number | null,
  floorHeight: number | null
): BoundingBox | null {
  if (
    floorWidth !== null &&
    floorHeight !== null &&
    floorWidth > 0 &&
    floorHeight > 0
  ) {
    return { minX: 0, minY: 0, maxX: floorWidth, maxY: floorHeight };
  }
  return viewBoxBounds(viewBox);
}

export default function LocationLayoutCanvas({
  beds,
  greenhouses = [],
  conflictingGreenhouseIds = [],
  selectedGreenhouseId = null,
  greenhouseHandlers,
  onSurfaceTap,
  greenhouseActions,
  overlappingBedIds = [],
  viewBox,
  label,
  mode,
  selectedId = null,
  viewport,
  gridLayers = null,
  showNames = true,
  showDimensions = true,
  northAngle = null,
  showCardinalOrientation = true,
  floorWidth = null,
  floorHeight = null,
  cropsByBed,
  unplacedCountByBed,
  transplantPlacement,
  showPlants = false,
  associationLinks = [],
  associationFilterMode = 'all',
  showAssociations = true,
  onSelectAssociationLink,
  onInspectCrop,
  placementPreview = null,
  selectedCropId = null,
  selectedCropIds = new Set<string>(),
  toolMode = 'plant-single',
  isSowing = false,
  isPlacingCrops = false,
  brushDirectrix = null,
  brushCandidates = [],
  isBrushDrawing = false,
  brushBedId = null,
  boundingBox = null,
  boundingBoxBedId = null,
  marqueeBox = null,
  marqueeBedId = null,
  groupMovePreview = null,
  onPointerHover,
  cursorPreview = null,
  onSelectBed,
  onDeselect,
  onBedMove,
  onBedDragStart,
  onBedDragMove,
  onBedDragEnd,
  onBedRotate,
  onPlacementDragOver,
  onPlacementDragLeave,
  onPlacementDrop,
  onPlacementTap,
  onCropSelect,
  onCropClick,
  onCropDragStart,
  onCropDragMove,
  onCropDragEnd,
  onBrushPointerDown,
  onBrushPointerMove,
  onBrushPointerUp,
  onBrushPointerCancel,
  onMarqueePointerDown,
  onMarqueePointerMove,
  onMarqueePointerUp,
  onBedUnplace,
  onBedEdit,
  onBedDelete,
  onBedViewAnomalies,
  onBedDuplicate,
  bedDuplicateDisabledReason,
  bedActionsDisabled = false,
  isMobile = false
}: LocationLayoutCanvasProps): JSX.Element {
  const interactive = mode === 'position';
  const showBedActions =
    interactive || (mode === 'read' && onBedViewAnomalies !== undefined);
  const isPlanting = mode === 'plants';
  const showCrops = mode === 'read' && showPlants && cropsByBed !== undefined;
  const showOccupancyHint = interactive && cropsByBed !== undefined;
  const showPlacementLayer = isPlanting && cropsByBed !== undefined;
  const shownCursor = isPlanting ? cursorPreview : null;
  const showAssociationsLayer =
    showAssociations && !interactive && associationLinks.length > 0;
  const floor = floorBounds(viewBox, floorWidth, floorHeight);
  const selectedBed = beds.find((bed) => bed.id === selectedId);
  const showGrid =
    (mode === 'read' || mode === 'plants') && gridLayers !== null;
  const gridBeds = selectedBed ? [selectedBed] : beds;
  const dragRef = useRef<{ id: string; x: number; y: number } | null>(null);
  const surfaceDownRef = useRef<{ x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const transformGroupRef = useRef<SVGGElement>(null);
  const cropDragActiveRef = useRef(false);
  const pressRef = useRef<{ x: number; y: number; moved: boolean } | null>(
    null
  );
  const pressedHoleCropRef = useRef<string | null>(null);
  const surfaceGestureRef = useRef<'brush' | 'select' | 'pan' | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const hoverPointRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredCropId, setHoveredCropId] = useState<string | null>(null);
  const [cropTooltip, setCropTooltip] = useState<{
    readonly label: string;
    readonly x: number;
    readonly y: number;
  } | null>(null);

  const [containerSize, setContainerSize] = useState<{
    readonly width: number;
    readonly height: number;
  }>({ width: 800, height: 600 });
  const [isDraggingBed, setIsDraggingBed] = useState(false);
  const dragStartPointRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof ResizeObserver === 'undefined') return;

    const update = () => {
      const rect = svg.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const basePxPerCm = viewBoxPixelScale(viewBox, containerSize);
  const { setMaxZoom } = viewport;
  useEffect(() => {
    setMaxZoom(layoutMaxZoom(basePxPerCm));
  }, [setMaxZoom, basePxPerCm]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const HOVER_TOOLTIP_DELAY_MS = 1000;

  const toContainerPoint = (
    clientX: number,
    clientY: number
  ): { x: number; y: number } => {
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const clearHoverTimer = (): void => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const handleCropHoverEnter = (
    cropId: string,
    label: string,
    event: PointerEvent<SVGGElement>
  ): void => {
    setHoveredCropId(cropId);
    hoverPointRef.current = toContainerPoint(event.clientX, event.clientY);
    clearHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      setCropTooltip({
        label,
        x: hoverPointRef.current.x,
        y: hoverPointRef.current.y
      });
    }, HOVER_TOOLTIP_DELAY_MS);
  };

  const handleCropHoverMove = (event: PointerEvent<SVGGElement>): void => {
    hoverPointRef.current = toContainerPoint(event.clientX, event.clientY);
    setCropTooltip((prev) =>
      prev
        ? { ...prev, x: hoverPointRef.current.x, y: hoverPointRef.current.y }
        : prev
    );
  };

  const handleCropHoverLeave = (): void => {
    setHoveredCropId(null);
    clearHoverTimer();
    setCropTooltip(null);
  };

  const selectedMenu = selectionMenu({
    selectedBed,
    selectedGreenhouse: greenhouses.find(
      (item) => item.id === selectedGreenhouseId
    ),
    interactive,
    showBedActions,
    greenhouseActions,
    bedHandlers: {
      onRotate: canRotateBed(selectedBed)
        ? () => onBedRotate?.(selectedBed.id, 90)
        : undefined,
      onUnplace: onBedUnplace,
      onEdit: onBedEdit,
      onDelete: onBedDelete,
      onDuplicateBed: onBedDuplicate,
      duplicateBedDisabledReason: bedDuplicateDisabledReason,
      onViewAnomalies: onBedViewAnomalies
    }
  });

  const clientToGlobal = (clientX: number, clientY: number): Point | null =>
    clientPointToGlobal(transformGroupRef.current, clientX, clientY);
  const hover = useCanvasPointerHover(
    viewport,
    clientToGlobal,
    isPlanting ? onPointerHover : undefined,
    cropsByBed
  );

  const handlePlacementDragOver = (event: DragEvent<SVGSVGElement>): void => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    const global = clientToGlobal(event.clientX, event.clientY);
    if (global) onPlacementDragOver?.(global);
  };

  const handlePlacementDrop = (event: DragEvent<SVGSVGElement>): void => {
    event.preventDefault();
    const plantId = readDraggedPlantId(event.dataTransfer);
    const global = clientToGlobal(event.clientX, event.clientY);
    if (plantId && global) onPlacementDrop?.(global, plantId);
  };

  const resolveCropForTap = (
    global: Point | null,
    bedId: string
  ): string | null => {
    if (!global || !cropsByBed) return null;
    const bed = beds.find((candidate) => candidate.id === bedId);
    const crops = cropsByBed.get(bedId);
    if (!bed || !crops) return null;
    return resolveCropAtPoint(globalToBedLocal(bed, global), crops);
  };

  const startPress = (event: PointerEvent<SVGElement>): void => {
    pressRef.current = { x: event.clientX, y: event.clientY, moved: false };
  };

  const hasLeftPress = (event: PointerEvent<SVGElement>): boolean => {
    const press = pressRef.current;
    if (!press) return true;
    press.moved =
      press.moved ||
      Math.hypot(event.clientX - press.x, event.clientY - press.y) >
        moveThresholdForPointerType(event.pointerType);
    return press.moved;
  };

  const findHoleCropId = (cropId: string, bedId: string): string | null => {
    const isSeedbed = beds.some(
      (bed) => bed.id === bedId && bed.bedType === 'seedbed'
    );
    const crop = cropsByBed?.get(bedId)?.find((item) => item.id === cropId);
    return isSeedbed && crop?.holeId ? crop.id : null;
  };

  const handleCropPointerDown = (
    cropId: string,
    bedId: string,
    event: PointerEvent<SVGGElement>
  ): void => {
    if (isPlanting && toolMode === 'select') {
      pressedHoleCropRef.current = findHoleCropId(cropId, bedId);
      return;
    }
    event.stopPropagation();
    startPress(event);
    const global = clientToGlobal(event.clientX, event.clientY);
    const resolvedId = resolveCropForTap(global, bedId) ?? cropId;
    onCropSelect?.(resolvedId);
    if (!global || !onCropDragStart) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    cropDragActiveRef.current = true;
    onCropDragStart(resolvedId, bedId, event.pointerType, global);
  };

  const handleCropPointerMove = (event: PointerEvent<SVGGElement>): void => {
    if (!cropDragActiveRef.current || !hasLeftPress(event)) return;
    const global = clientToGlobal(event.clientX, event.clientY);
    if (global) onCropDragMove?.(global);
  };

  const handleCropPointerUp = (event: PointerEvent<SVGGElement>): void => {
    if (!cropDragActiveRef.current) return;
    cropDragActiveRef.current = false;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    if (!hasLeftPress(event)) {
      onCropDragEnd?.(null);
      return;
    }
    const global = clientToGlobal(event.clientX, event.clientY);
    if (global) onCropDragEnd?.(global);
  };

  const startSurfacePan = (event: PointerEvent<SVGSVGElement>): void => {
    surfaceGestureRef.current = 'pan';
    surfaceDownRef.current = { x: event.clientX, y: event.clientY };
    viewport.onPointerDown(event);
  };

  const handleSurfacePointerDown = (
    event: PointerEvent<SVGSVGElement>
  ): void => {
    const pressedHoleCropId = pressedHoleCropRef.current;
    pressedHoleCropRef.current = null;
    if (isPlanting && (toolMode === 'brush' || toolMode === 'select')) {
      const global = clientToGlobal(event.clientX, event.clientY);
      const insideBed = global ? findBedAtPoint(beds, global) : null;
      if (!global || !insideBed) {
        startSurfacePan(event);
        return;
      }
      if (insideBed.id !== selectedId) {
        onSelectBed?.(insideBed.id);
        return;
      }
      if (toolMode === 'brush') {
        surfaceGestureRef.current = 'brush';
        onBrushPointerDown?.(global);
      } else {
        surfaceGestureRef.current = 'select';
        startPress(event);
        onMarqueePointerDown?.(global, event.shiftKey, pressedHoleCropId);
      }
      return;
    }
    startSurfacePan(event);
  };

  const handleSurfacePointerMove = (
    event: PointerEvent<SVGSVGElement>
  ): void => {
    hover.track(event);
    if (isPlanting && (toolMode === 'brush' || toolMode === 'select')) {
      if (surfaceGestureRef.current === 'pan') {
        viewport.onPointerMove(event);
        return;
      }
      if (surfaceGestureRef.current === 'select' && !hasLeftPress(event)) {
        return;
      }
      const global = clientToGlobal(event.clientX, event.clientY);
      if (!global) return;
      if (toolMode === 'brush') onBrushPointerMove?.(global);
      else onMarqueePointerMove?.(global, event.shiftKey);
      return;
    }
    viewport.onPointerMove(event);
  };

  const finishSurfacePanUp = (event: PointerEvent<SVGSVGElement>): void => {
    viewport.onPointerUp(event);
    const panStart = surfaceDownRef.current;
    surfaceDownRef.current = null;
    if (!panStart) return;
    const panDistance = Math.hypot(
      event.clientX - panStart.x,
      event.clientY - panStart.y
    );
    if (panDistance <= moveThresholdForPointerType(event.pointerType)) {
      onDeselect?.();
    }
  };

  const finishPlantingToolUp = (event: PointerEvent<SVGSVGElement>): void => {
    const gesture = surfaceGestureRef.current;
    surfaceGestureRef.current = null;
    if (gesture === 'pan') {
      finishSurfacePanUp(event);
      return;
    }
    viewport.onPointerUp(event);
    if (toolMode === 'brush') onBrushPointerUp?.();
    else onMarqueePointerUp?.();
  };

  const handlePlantingSurfaceTap = (
    event: PointerEvent<SVGSVGElement>
  ): void => {
    const global = clientToGlobal(event.clientX, event.clientY);
    if (!global) return;
    const insideBed = findBedAtPoint(beds, global);
    if (insideBed) onSelectBed?.(insideBed.id);
    else onDeselect?.();
    onPlacementTap?.(global);
  };

  const finishSurfaceTapUp = (event: PointerEvent<SVGSVGElement>): void => {
    viewport.onPointerUp(event);
    const start = surfaceDownRef.current;
    surfaceDownRef.current = null;
    if (!start) return;
    const movedDistance = Math.hypot(
      event.clientX - start.x,
      event.clientY - start.y
    );
    if (movedDistance > moveThresholdForPointerType(event.pointerType)) return;
    if (isPlanting) {
      handlePlantingSurfaceTap(event);
      return;
    }
    onDeselect?.();
    const global = interactive && clientToGlobal(event.clientX, event.clientY);
    if (global) onSurfaceTap?.(global);
  };

  const handleSurfacePointerUp = (event: PointerEvent<SVGSVGElement>): void => {
    hover.release(event);
    if (isPlanting && (toolMode === 'brush' || toolMode === 'select')) {
      finishPlantingToolUp(event);
      return;
    }
    finishSurfaceTapUp(event);
  };

  const handleSurfacePointerCancel = (
    event: PointerEvent<SVGSVGElement>
  ): void => {
    const gesture = surfaceGestureRef.current;
    surfaceGestureRef.current = null;
    surfaceDownRef.current = null;
    viewport.onPointerUp(event);
    if (gesture === 'brush') onBrushPointerCancel?.();
    else if (gesture === 'select') onMarqueePointerUp?.();
  };
  const pxPerCm = basePxPerCm * viewport.zoom;
  const center = viewBoxCenter(viewBox);
  const transform = `translate(${viewport.panX}, ${viewport.panY}) translate(${center.x}, ${center.y}) scale(${viewport.zoom}) translate(${-center.x}, ${-center.y})`;

  const handleBedPointerDown = (
    id: string,
    event: PointerEvent<SVGGElement>
  ): void => {
    event.stopPropagation();
    onSelectBed?.(id);
    if (!interactive) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = { id, x: event.clientX, y: event.clientY };
    dragStartPointRef.current = { x: event.clientX, y: event.clientY };
    setIsDraggingBed(false);
    onBedDragStart?.(id, event.pointerType);
  };

  const handleBedPointerMove = (event: PointerEvent<SVGGElement>): void => {
    const drag = dragRef.current;
    if (!drag) return;
    const dxPixels = event.clientX - drag.x;
    const dyPixels = event.clientY - drag.y;
    dragRef.current = { id: drag.id, x: event.clientX, y: event.clientY };

    const start = dragStartPointRef.current;
    if (start) {
      const moved = Math.hypot(
        event.clientX - start.x,
        event.clientY - start.y
      );
      if (moved > moveThresholdForPointerType(event.pointerType)) {
        setIsDraggingBed(true);
      }
    }

    onBedDragMove?.(
      pixelToCm(dxPixels, viewport.zoom),
      pixelToCm(dyPixels, viewport.zoom)
    );
  };

  const handleBedPointerUp = (event: PointerEvent<SVGGElement>): void => {
    const wasDragging = dragRef.current !== null;
    dragRef.current = null;
    dragStartPointRef.current = null;
    setIsDraggingBed(false);
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (wasDragging) {
      onBedDragEnd?.();
    }
  };

  const handleLostPointerCapture = (): void => {
    if (dragRef.current) {
      dragRef.current = null;
      dragStartPointRef.current = null;
      setIsDraggingBed(false);
      onBedDragEnd?.();
    }
  };

  const handleBedKeyDown = (
    id: string,
    event: KeyboardEvent<SVGGElement>
  ): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectBed?.(id);
      return;
    }
    if (!interactive) return;
    const step = event.shiftKey ? COARSE_STEP_CM : FINE_STEP_CM;
    const moves: Record<string, [number, number]> = {
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0]
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      onBedMove?.(id, move[0], move[1]);
      return;
    }
    if (event.key === ']') onBedRotate?.(id, ROTATE_STEP_DEGREES);
    if (event.key === '[') onBedRotate?.(id, -ROTATE_STEP_DEGREES);
  };

  return (
    <div
      ref={rootRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden'
      }}
    >
      <svg
        ref={svgRef}
        className={`location-layout-canvas__svg ${
          viewport.isDragging ? 'location-layout-canvas__svg--dragging' : ''
        }`}
        role="graphics-document"
        aria-label={label}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handleSurfacePointerMove}
        onPointerUp={handleSurfacePointerUp}
        onPointerCancel={handleSurfacePointerCancel}
        onPointerLeave={hover.leave}
        onDoubleClick={viewport.resetZoom}
        onDragOver={isPlanting ? handlePlacementDragOver : undefined}
        onDragLeave={isPlanting ? onPlacementDragLeave : undefined}
        onDrop={isPlanting ? handlePlacementDrop : undefined}
      >
        {floor && (
          <defs>
            <pattern
              id={FLOOR_DOT_PATTERN_ID}
              x={0}
              y={0}
              width={GRID_SPACING_CM}
              height={GRID_SPACING_CM}
              patternUnits="userSpaceOnUse"
            >
              <circle
                className="location-layout-canvas__floor-dot"
                cx={0}
                cy={0}
                r={1.4}
              />
            </pattern>
          </defs>
        )}
        <g ref={transformGroupRef} transform={transform}>
          {floor && (
            <rect
              className="location-layout-canvas__floor"
              x={floor.minX}
              y={floor.minY}
              width={floor.maxX - floor.minX}
              height={floor.maxY - floor.minY}
              fill={`url(#${FLOOR_DOT_PATTERN_ID})`}
              pointerEvents="none"
            />
          )}
          <LayoutGreenhouseLayer
            greenhouses={greenhouses}
            interactive={mode === 'position'}
            selectedId={selectedGreenhouseId}
            conflictingIds={conflictingGreenhouseIds}
            pxPerCm={pxPerCm}
            {...greenhouseHandlers}
          />
          {beds.map((bed) => {
            const center = bedCenter(bed);
            const isSelected = bed.id === selectedId;
            const bedLabel = layoutBedLabel(bed, unplacedCountByBed);

            return (
              <g
                key={bed.id}
                className={`location-layout-canvas__bed ${
                  isSelected ? 'location-layout-canvas__bed--selected' : ''
                } ${overlappingBedIds.includes(bed.id) ? 'location-layout-canvas__bed--overlapping' : ''}`}
                data-bed-id={bed.id}
                role="button"
                tabIndex={0}
                aria-label={bedLabel}
                aria-pressed={isSelected}
                onPointerDown={
                  isPlanting
                    ? undefined
                    : (event) => handleBedPointerDown(bed.id, event)
                }
                onPointerMove={interactive ? handleBedPointerMove : undefined}
                onPointerUp={interactive ? handleBedPointerUp : undefined}
                onPointerCancel={
                  interactive ? handleLostPointerCapture : undefined
                }
                onLostPointerCapture={
                  interactive ? handleLostPointerCapture : undefined
                }
                onKeyDown={(event) => handleBedKeyDown(bed.id, event)}
              >
                <LayoutBedShape bed={bed} />
                {showNames && (
                  <text
                    className="location-layout-canvas__name"
                    x={center.x}
                    y={center.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {bed.name}
                  </text>
                )}
              </g>
            );
          })}
          {selectedBed && showDimensions && (
            <g
              className="location-layout-canvas__dimensions"
              transform={layoutBedTransform(selectedBed)}
              pointerEvents="none"
            >
              <LayoutBedDimensions
                width={selectedBed.width}
                height={selectedBed.height}
              />
            </g>
          )}
          {selectedBed && showCardinalOrientation && (
            <g
              className="location-layout-canvas__cardinal-labels"
              transform={layoutBedTransform(selectedBed)}
              pointerEvents="none"
            >
              <LayoutBedCardinalEdgeLabels
                width={selectedBed.width}
                height={selectedBed.height}
                cardinals={getBedEdgeCardinals(
                  calculateNetAzimuth(
                    northAngle,
                    effectiveRotation(selectedBed)
                  )
                )}
                zoom={viewport.zoom}
              />
            </g>
          )}
          {showGrid &&
            gridLayers &&
            gridBeds.map((bed) => (
              <g
                key={`grid-${bed.id}`}
                className="location-layout-canvas__grid-overlay"
                transform={layoutBedTransform(bed)}
                pointerEvents="none"
              >
                <BedGridLayers
                  width={bed.width}
                  height={bed.height}
                  activeLayers={gridLayers}
                />
              </g>
            ))}
          {showAssociationsLayer && associationLinks && (
            <LocationAssociationsLayer
              links={associationLinks}
              filterMode={associationFilterMode}
              highlightCropId={showCrops ? hoveredCropId : null}
              isPointerTransparent={isSowing || isPlacingCrops}
              onSelectLink={onSelectAssociationLink}
            />
          )}
          {showOccupancyHint && cropsByBed && (
            <LocationCropsLayer
              beds={beds}
              cropsByBed={cropsByBed}
              pxPerCm={pxPerCm}
              decorative
            />
          )}
          {showCrops && cropsByBed && (
            <LocationCropsLayer
              beds={beds}
              cropsByBed={cropsByBed}
              pxPerCm={pxPerCm}
              onInspectCrop={onInspectCrop}
              onSelectCrop={(cropId) => onCropSelect?.(cropId)}
              onCropHoverEnter={handleCropHoverEnter}
              onCropHoverMove={handleCropHoverMove}
              onCropHoverLeave={handleCropHoverLeave}
            />
          )}
          {showPlacementLayer && cropsByBed && (
            <LocationPlacementLayer
              beds={beds}
              cropsByBed={cropsByBed}
              pxPerCm={pxPerCm}
              isSowing={isSowing}
              selectedCropId={selectedCropId}
              selectedCropIds={selectedCropIds}
              preview={placementPreview}
              brushDirectrix={brushDirectrix}
              brushCandidates={brushCandidates}
              isBrushDrawing={isBrushDrawing}
              brushBedId={brushBedId}
              boundingBox={boundingBox}
              boundingBoxBedId={boundingBoxBedId}
              marqueeBox={marqueeBox}
              marqueeBedId={marqueeBedId}
              groupMovePreview={groupMovePreview}
              onSelectCrop={(cropId) => onCropSelect?.(cropId)}
              onCropClick={onCropClick}
              onCropPointerDown={handleCropPointerDown}
              onCropPointerMove={handleCropPointerMove}
              onCropPointerUp={handleCropPointerUp}
            />
          )}
          <LocationCursorPreviewLayer beds={beds} preview={shownCursor} />
          {transplantPlacement && (
            <TransplantPlacementLayer {...transplantPlacement} />
          )}
        </g>
      </svg>
      {selectedMenu && !isDraggingBed && !isMobile && (
        <LayoutSelectionActionsMenu
          key={selectedMenu.key}
          placement={selectedMenu.placement}
          itemName={selectedMenu.itemName}
          actions={selectedMenu.actions}
          triggerLabel={selectedMenu.triggerLabel}
          viewBox={viewBox}
          container={containerSize}
          zoom={viewport.zoom}
          panX={viewport.panX}
          panY={viewport.panY}
          disabled={bedActionsDisabled}
        />
      )}
      {showCrops && cropTooltip && (
        <div
          className="location-layout-canvas__crop-tooltip"
          role="tooltip"
          style={{ left: cropTooltip.x, top: cropTooltip.y }}
        >
          {cropTooltip.label}
        </div>
      )}
    </div>
  );
}
