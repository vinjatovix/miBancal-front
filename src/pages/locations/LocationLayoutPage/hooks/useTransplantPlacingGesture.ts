import { useCallback } from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  findBedAtPoint,
  globalToBedLocal
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import {
  TRANSPLANT_GESTURES,
  type TransplantGesture
} from './transplantDistribution';
import type { GestureTrack } from './transplantSession';

export const TRANSPLANT_LINE_MIN_CM = 2;

export interface TransplantPlacedTarget {
  readonly id: string;
  readonly position: Point;
  readonly vitalRadius: number;
}

export interface UseTransplantPlacingGestureParams {
  readonly beds: readonly ResolvedBed[];
  readonly destinationBedId: string | null;
  readonly placed: readonly TransplantPlacedTarget[];
  readonly track: GestureTrack | null;
  readonly getTrack: () => GestureTrack | null;
  readonly setTrack: (track: GestureTrack | null) => void;
  readonly onGesture: (gesture: TransplantGesture) => void;
  readonly onDragPlaced: (cropId: string, position: Point) => void;
  readonly onUnplace: (cropId: string) => void;
}

function length(track: GestureTrack): number {
  return Math.hypot(track.to.x - track.from.x, track.to.y - track.from.y);
}

function toGesture(track: GestureTrack): TransplantGesture {
  return length(track) < TRANSPLANT_LINE_MIN_CM
    ? { kind: TRANSPLANT_GESTURES.point, at: track.from }
    : { kind: TRANSPLANT_GESTURES.line, from: track.from, to: track.to };
}

function placedAt(
  placed: readonly TransplantPlacedTarget[],
  local: Point
): string | null {
  const hit = placed.find(
    (crop) =>
      Math.hypot(crop.position.x - local.x, crop.position.y - local.y) <=
      crop.vitalRadius
  );
  return hit?.id ?? null;
}

export function useTransplantPlacingGesture({
  beds,
  destinationBedId,
  placed,
  track,
  getTrack,
  setTrack,
  onGesture,
  onDragPlaced,
  onUnplace
}: UseTransplantPlacingGestureParams) {
  const localIn = useCallback(
    (global: Point): Point | null => {
      const bed = findBedAtPoint(beds, global);
      if (!bed || destinationBedId === null) return null;
      return bed.id === destinationBedId ? globalToBedLocal(bed, global) : null;
    },
    [beds, destinationBedId]
  );

  const pointerDown = useCallback(
    (global: Point) => {
      const local = localIn(global);
      setTrack(
        local
          ? { from: local, to: local, cropId: placedAt(placed, local) }
          : null
      );
    },
    [localIn, placed, setTrack]
  );

  const pointerMove = useCallback(
    (global: Point) => {
      const current = getTrack();
      const local = localIn(global);
      if (current && local) setTrack({ ...current, to: local });
    },
    [localIn, getTrack, setTrack]
  );

  const finish = (current: GestureTrack): void => {
    if (current.cropId === null) onGesture(toGesture(current));
    else if (length(current) < TRANSPLANT_LINE_MIN_CM)
      onUnplace(current.cropId);
    else onDragPlaced(current.cropId, current.to);
  };

  const pointerUp = () => {
    const current = getTrack();
    if (!current) return;
    setTrack(null);
    finish(current);
  };

  const cancelGesture = useCallback((): boolean => {
    if (!getTrack()) return false;
    setTrack(null);
    return true;
  }, [getTrack, setTrack]);

  return {
    gesture: track?.cropId === null ? toGesture(track) : null,
    drag: track?.cropId ? { cropId: track.cropId, position: track.to } : null,
    pointerDown,
    pointerMove,
    pointerUp,
    cancelGesture
  };
}
