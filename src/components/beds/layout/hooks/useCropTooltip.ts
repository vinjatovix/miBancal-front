import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type RefObject
} from 'react';

import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { LayoutMode } from '../utils/layoutTypes';

const HOVER_TOOLTIP_DELAY_MS = 1000;
const MIN_SPACE_ABOVE_PX = 80;

export const TOOLTIP_ANCHORS = {
  start: 'start',
  middle: 'middle',
  end: 'end'
} as const;

type TooltipAnchor = (typeof TOOLTIP_ANCHORS)[keyof typeof TOOLTIP_ANCHORS];

export type CropPointerEvent = Pick<
  PointerEvent<Element>,
  'clientX' | 'clientY' | 'pointerType' | 'buttons'
>;

export interface CropHoverHandlers {
  readonly onCropHoverEnter: (
    cropId: string,
    label: string,
    event: CropPointerEvent
  ) => void;
  readonly onCropHoverMove: (event: CropPointerEvent) => void;
  readonly onCropHoverLeave: () => void;
}

export interface CropNodeHover {
  readonly onPointerEnter: (event: CropPointerEvent) => void;
  readonly onPointerMove: (event: CropPointerEvent) => void;
  readonly onPointerLeave: () => void;
}

interface TooltipPlace {
  readonly x: number;
  readonly y: number;
  readonly anchor: TooltipAnchor;
  readonly isBelow: boolean;
}

export interface CropTooltip extends TooltipPlace {
  readonly label: string;
  readonly mode: LayoutMode;
}

export interface UseCropTooltipParams {
  readonly containerRef: RefObject<HTMLElement | null>;
  readonly isActive: boolean;
  readonly mode: LayoutMode;
  readonly cropsByBed:
    ReadonlyMap<string, readonly CropPlacementItem[]> | undefined;
}

const ORIGIN: TooltipPlace = {
  x: 0,
  y: 0,
  anchor: TOOLTIP_ANCHORS.start,
  isBelow: true
};

function anchorAt(x: number, width: number): TooltipAnchor {
  if (x < width / 3) return TOOLTIP_ANCHORS.start;
  return x > (width * 2) / 3 ? TOOLTIP_ANCHORS.end : TOOLTIP_ANCHORS.middle;
}

function placeIn(
  container: HTMLElement | null,
  { clientX, clientY }: CropPointerEvent
): TooltipPlace {
  if (!container) return ORIGIN;
  const { left, top, width } = container.getBoundingClientRect();
  const x = clientX - left;
  const y = clientY - top;
  return {
    x,
    y,
    anchor: anchorAt(x, width),
    isBelow: y < MIN_SPACE_ABOVE_PX
  };
}

function hasCrop(
  cropsByBed: UseCropTooltipParams['cropsByBed'],
  cropId: string | null
): boolean {
  return [...(cropsByBed?.values() ?? [])].some((crops) =>
    crops.some(({ id }) => id === cropId)
  );
}

function isMousePressed({ pointerType, buttons }: CropPointerEvent): boolean {
  return pointerType !== 'touch' && buttons !== 0;
}

export function useCropTooltip({
  containerRef,
  isActive,
  mode,
  cropsByBed
}: UseCropTooltipParams) {
  const timerRef = useRef<number | null>(null);
  const placeRef = useRef<TooltipPlace>(ORIGIN);
  const [hoveredCropId, setHoveredCropId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<CropTooltip | null>(null);

  const isHoveredInPlan = useMemo(
    () => hasCrop(cropsByBed, hoveredCropId),
    [cropsByBed, hoveredCropId]
  );
  const canShow = isActive && isHoveredInPlan;
  if (tooltip && (!canShow || tooltip.mode !== mode)) setTooltip(null);

  const clearTimer = useCallback((): void => {
    if (timerRef.current === null) return;
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  useEffect(() => {
    if (!canShow) clearTimer();
  }, [canShow, clearTimer]);

  useEffect(() => clearTimer, [mode, clearTimer]);

  const hide = (): void => {
    clearTimer();
    setTooltip(null);
  };

  const hoverHandlers: CropHoverHandlers = {
    onCropHoverEnter: (cropId, label, event) => {
      hide();
      setHoveredCropId(cropId);
      if (!isActive || isMousePressed(event)) return;
      placeRef.current = placeIn(containerRef.current, event);
      timerRef.current = window.setTimeout(() => {
        setTooltip({ label, mode, ...placeRef.current });
      }, HOVER_TOOLTIP_DELAY_MS);
    },
    onCropHoverMove: (event) => {
      placeRef.current = placeIn(containerRef.current, event);
      setTooltip((prev) => prev && { ...prev, ...placeRef.current });
    },
    onCropHoverLeave: () => {
      setHoveredCropId(null);
      hide();
    }
  };

  const hideOnPress = ({ pointerType }: CropPointerEvent): void => {
    if (pointerType !== 'touch') hide();
  };

  return { tooltip, hoveredCropId, hoverHandlers, hide, hideOnPress };
}
