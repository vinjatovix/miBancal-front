import { useCallback } from 'react';

import { calculateFitBounds } from '../../../../components/beds/layout/utils/layoutGeometry';
import {
  LAYOUT_MODES,
  type LayoutMode,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { ViewportCoordinates } from '../../../../components/beds/layout/utils/viewportTransition';
import { bedAabb } from '../../../../shared/utils/bedShape/footprintOverlap';
import { restingState } from './interaction/layoutInteractionReducer';
import { useInteractionMode } from './interaction/useInteractionMode';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';

export interface ViewportAnimator {
  readonly animateTo: (
    target: ViewportCoordinates,
    durationMs?: number
  ) => void;
}

export interface UseLayoutModeControllerParams {
  readonly viewport: ViewportAnimator;
  readonly beds: readonly ResolvedBed[];
  readonly viewBox: string;
  readonly initialMode?: LayoutMode;
  readonly interaction?: LayoutInteraction;
}

export interface LayoutModeController {
  readonly mode: LayoutMode;
  readonly setMode: (next: LayoutMode) => void;
  readonly enterPlanting: (bedId: string | null) => void;
}

function computeBedTarget(
  bed: ResolvedBed,
  viewBox: string,
  fillFactor = 0.8
): ViewportCoordinates | null {
  return calculateFitBounds(bedAabb(bed), viewBox, fillFactor);
}

export function useLayoutModeController({
  viewport,
  beds,
  viewBox,
  initialMode = LAYOUT_MODES.read,
  interaction
}: UseLayoutModeControllerParams): LayoutModeController {
  const { mode, setMode } = useInteractionMode(
    useSharedInteraction(interaction, restingState(initialMode))
  );

  const enterPlanting = useCallback(
    (bedId: string | null) => {
      setMode(LAYOUT_MODES.plants);

      if (!bedId) return;
      const targetBed = beds.find((b) => b.id === bedId);
      if (!targetBed) return;

      const target = computeBedTarget(targetBed, viewBox);
      if (target) {
        viewport.animateTo(target);
      }
    },
    [beds, viewBox, viewport, setMode]
  );

  return {
    mode,
    setMode,
    enterPlanting
  };
}
