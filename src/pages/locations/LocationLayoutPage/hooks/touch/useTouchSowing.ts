import { useState } from 'react';

import type { ResolvedBed } from '../../../../../components/beds/layout/utils/layoutTypes';
import { BRUSH_PATTERNS } from '../../../../../types/PlantInstance/brushSelectionTypes';
import { newCropSummary } from '../newCropSummary';
import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';

export interface UseTouchSowingParams {
  readonly placement: Pick<
    ReturnType<typeof useLayoutPlantPlacement>,
    | 'activePlantName'
    | 'brushPattern'
    | 'pendingCount'
    | 'sowingDay'
    | 'origin'
    | 'cancelPalettePlant'
  >;
  readonly activeBed: Pick<ResolvedBed, 'name'> | null;
  readonly isReadyToSow: boolean;
  readonly onFinish: () => void;
}

export interface SowingView {
  readonly plantName: string;
  readonly bedName: string | null;
  readonly summary: string;
  readonly placed: number;
  readonly isRow: boolean;
}

export interface TouchSowing {
  readonly view: SowingView | null;
  readonly finish: () => void;
}

export function useTouchSowing({
  placement,
  activeBed,
  isReadyToSow,
  onFinish
}: UseTouchSowingParams): TouchSowing {
  const { activePlantName, pendingCount, sowingDay, origin } = placement;
  const isSowing = isReadyToSow && activePlantName !== null;
  const [countAtStart, setCountAtStart] = useState<number | null>(null);

  if (isSowing && (countAtStart === null || pendingCount < countAtStart)) {
    setCountAtStart(pendingCount);
  }
  if (!isSowing && countAtStart !== null) setCountAtStart(null);

  return {
    view: isSowing
      ? {
          plantName: activePlantName,
          bedName: activeBed?.name ?? null,
          summary: newCropSummary(sowingDay, origin.control.value),
          placed: pendingCount - (countAtStart ?? pendingCount),
          isRow: placement.brushPattern !== BRUSH_PATTERNS.individual
        }
      : null,
    finish: () => {
      placement.cancelPalettePlant();
      onFinish();
    }
  };
}
