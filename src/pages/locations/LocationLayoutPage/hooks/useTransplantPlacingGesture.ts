import { useCallback, useMemo } from 'react';

import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { localPointInBed } from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import type { GestureTrack } from './transplantSession';
import { isTap, type UnplacedStroke } from './unplacedStrokeDistribution';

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
  readonly onStroke: (stroke: UnplacedStroke) => void;
  readonly onDragPlaced: (cropId: string, position: Point) => void;
  readonly onUnplace: (cropId: string) => void;
}

function strokeOf({ from, to }: GestureTrack): UnplacedStroke {
  return { start: from, current: to };
}

export function placedAt(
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
  onStroke,
  onDragPlaced,
  onUnplace
}: UseTransplantPlacingGestureParams) {
  const localIn = useCallback(
    (global: Point) => localPointInBed(beds, destinationBedId, global),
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
    if (current.cropId === null) onStroke(strokeOf(current));
    else if (isTap(strokeOf(current))) onUnplace(current.cropId);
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

  const stroke = useMemo(
    () => (track?.cropId === null ? strokeOf(track) : null),
    [track]
  );
  const drag = useMemo(
    () => (track?.cropId ? { cropId: track.cropId, position: track.to } : null),
    [track]
  );

  return {
    stroke,
    drag,
    pointerDown,
    pointerMove,
    pointerUp,
    cancelGesture
  };
}
