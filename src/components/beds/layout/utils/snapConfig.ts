import type { BedPlacement } from '../../../../shared/utils/bedShape/bedShapeTypes';
import { bedAabb } from '../../../../shared/utils/bedShape/footprintOverlap';
import type { BedPosition } from '../../../../types/Location/LocationLayout';
import type { BoundingBox } from './layoutGeometry';
import type { PointerKind } from './pointerThreshold';

export const SNAP_THRESHOLD_CM = 20;
export const SNAP_THRESHOLD_TOUCH_CM = 30;
export const GRID_SPACING_CM = 30;

export function snapThresholdFor(kind: PointerKind): number {
  return kind === 'mouse' ? SNAP_THRESHOLD_CM : SNAP_THRESHOLD_TOUCH_CM;
}

export interface SnapOptions {
  readonly enabled: boolean;
  readonly threshold?: number;
  readonly gridSpacing?: number;
}

interface SnapShift {
  readonly dx: number;
  readonly dy: number;
  readonly gap: number;
}

function rangesOverlap(
  minA: number,
  maxA: number,
  minB: number,
  maxB: number
): boolean {
  return minA <= maxB && minB <= maxA;
}

function axisShift(
  draggedMin: number,
  draggedMax: number,
  neighborMin: number,
  neighborMax: number,
  threshold: number
): number | null {
  const afterGap = draggedMin - neighborMax;
  if (afterGap >= 0 && afterGap <= threshold) return neighborMax - draggedMin;
  const beforeGap = neighborMin - draggedMax;
  if (beforeGap >= 0 && beforeGap <= threshold) return neighborMin - draggedMax;
  return null;
}

function shiftFor(
  dragged: BoundingBox,
  neighbor: BoundingBox,
  threshold: number
): SnapShift | null {
  if (rangesOverlap(dragged.minY, dragged.maxY, neighbor.minY, neighbor.maxY)) {
    const dx = axisShift(
      dragged.minX,
      dragged.maxX,
      neighbor.minX,
      neighbor.maxX,
      threshold
    );
    if (dx !== null) return { dx, dy: 0, gap: Math.abs(dx) };
  }
  if (rangesOverlap(dragged.minX, dragged.maxX, neighbor.minX, neighbor.maxX)) {
    const dy = axisShift(
      dragged.minY,
      dragged.maxY,
      neighbor.minY,
      neighbor.maxY,
      threshold
    );
    if (dy !== null) return { dx: 0, dy, gap: Math.abs(dy) };
  }
  return null;
}

export function snappedPosition(
  dragged: BedPlacement,
  neighbors: readonly BedPlacement[],
  options: SnapOptions
): BedPosition {
  const { position } = dragged;

  if (options.enabled) {
    const threshold = options.threshold ?? SNAP_THRESHOLD_CM;
    const draggedBox = bedAabb(dragged);

    let best: SnapShift | null = null;
    for (const neighbor of neighbors) {
      const shift = shiftFor(draggedBox, bedAabb(neighbor), threshold);
      if (shift && (!best || shift.gap < best.gap)) best = shift;
    }

    if (best) return { x: position.x + best.dx, y: position.y + best.dy };
  }

  if (options.gridSpacing && options.gridSpacing > 0) {
    return {
      x: snapToGrid(position.x, options.gridSpacing),
      y: snapToGrid(position.y, options.gridSpacing)
    };
  }

  return position;
}

function snapToGrid(value: number, spacing: number): number {
  return Math.round(value / spacing) * spacing;
}
