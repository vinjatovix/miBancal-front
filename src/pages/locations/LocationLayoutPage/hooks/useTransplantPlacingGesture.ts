import { useCallback, useState } from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  findBedAtPoint,
  globalToBedLocal
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import type { TransplantGesture } from './transplantDistribution';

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
  readonly onGesture: (gesture: TransplantGesture) => void;
  readonly onDragPlaced: (cropId: string, position: Point) => void;
  readonly onUnplace: (cropId: string) => void;
}

interface GestureTrack {
  readonly from: Point;
  readonly to: Point;
  readonly cropId: string | null;
}

function length(track: GestureTrack): number {
  return Math.hypot(track.to.x - track.from.x, track.to.y - track.from.y);
}

function toGesture(track: GestureTrack): TransplantGesture {
  return length(track) < TRANSPLANT_LINE_MIN_CM
    ? { kind: 'point', at: track.from }
    : { kind: 'line', from: track.from, to: track.to };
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
  onGesture,
  onDragPlaced,
  onUnplace
}: UseTransplantPlacingGestureParams) {
  const [track, setTrack] = useState<GestureTrack | null>(null);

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
    [localIn, placed]
  );

  const pointerMove = useCallback(
    (global: Point) => {
      const local = localIn(global);
      if (!local) return;
      setTrack((current) => (current ? { ...current, to: local } : current));
    },
    [localIn]
  );

  const finish = (current: GestureTrack): void => {
    if (current.cropId === null) onGesture(toGesture(current));
    else if (length(current) < TRANSPLANT_LINE_MIN_CM)
      onUnplace(current.cropId);
    else onDragPlaced(current.cropId, current.to);
  };

  const pointerUp = () => {
    if (track) finish(track);
    setTrack(null);
  };

  const cancelGesture = useCallback((): boolean => {
    if (!track) return false;
    setTrack(null);
    return true;
  }, [track]);

  return {
    gesture: track?.cropId === null ? toGesture(track) : null,
    drag: track?.cropId ? { cropId: track.cropId, position: track.to } : null,
    pointerDown,
    pointerMove,
    pointerUp,
    cancelGesture
  };
}
