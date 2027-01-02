import { useEffect, useRef, useState } from 'react';

import { t } from '../../../../../i18n/core/t';
import '../../../../../i18n/messages/touchPlan';
import { TOAST_VARIANTS } from '../../../../../shared/toast/toastStore';
import { useToastActions } from '../../../../../shared/toast/useToast';
import type { ResolvedBed } from '../../../../../components/beds/layout/utils/layoutTypes';
import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';
import {
  placingProgressOf,
  type PlacingBatch,
  type PlacingProgress
} from './placingBatch';

export interface UsePlacingBatchParams {
  readonly beds: readonly Pick<ResolvedBed, 'id' | 'name'>[];
  readonly placement: Pick<
    ReturnType<typeof useLayoutPlantPlacement>,
    | 'selectedUnplacedCrops'
    | 'effectiveCropsByBed'
    | 'effectiveUnplacedByBed'
    | 'clearSelection'
  >;
  readonly isReadyToPlace: boolean;
  readonly onFinish: () => void;
}

export interface PlacingView extends PlacingProgress {
  readonly bedId: string;
  readonly bedName: string;
  readonly plantNames: readonly string[];
}

export interface PlacingBatchControls {
  readonly view: PlacingView | null;
  readonly marked: { readonly bedName: string; readonly count: number } | null;
  readonly finish: () => void;
}

interface BatchEnding {
  readonly isLost: boolean;
}

export function usePlacingBatch({
  beds,
  placement,
  isReadyToPlace,
  onFinish
}: UsePlacingBatchParams): PlacingBatchControls {
  const {
    selectedUnplacedCrops: marks,
    effectiveCropsByBed: placedByBed,
    effectiveUnplacedByBed: unplacedByBed,
    clearSelection
  } = placement;
  const { showToast } = useToastActions();
  const [batch, setBatch] = useState<PlacingBatch | null>(null);
  const [ending, setEnding] = useState<BatchEnding | null>(null);
  const markedBed = beds.find(({ id }) => id === marks[0]?.bedId);

  if (!batch && isReadyToPlace && markedBed) {
    setBatch({
      bedId: markedBed.id,
      bedName: markedBed.name,
      cropIds: new Set(marks.map(({ id }) => id))
    });
  }
  if (batch && !isReadyToPlace) {
    const { placed, remaining } = placingProgressOf(
      batch,
      placedByBed,
      unplacedByBed
    );
    setBatch(null);
    setEnding({ isLost: placed === 0 && remaining === 0 });
  }

  const finishRef = useRef<(isLost: boolean) => void>(() => undefined);

  useEffect(() => {
    finishRef.current = (isLost) => {
      if (isLost) {
        showToast({
          message: t('touchPlan.placing.lost'),
          variant: TOAST_VARIANTS.warning
        });
      }
      clearSelection();
      onFinish();
    };
  });

  useEffect(() => {
    if (ending) finishRef.current(ending.isLost);
  }, [ending]);

  return {
    view:
      batch && isReadyToPlace
        ? {
            ...placingProgressOf(batch, placedByBed, unplacedByBed),
            bedId: batch.bedId,
            bedName: batch.bedName,
            plantNames: [...new Set(marks.map(({ commonName }) => commonName))]
          }
        : null,
    marked: markedBed ? { bedName: markedBed.name, count: marks.length } : null,
    finish: clearSelection
  };
}
