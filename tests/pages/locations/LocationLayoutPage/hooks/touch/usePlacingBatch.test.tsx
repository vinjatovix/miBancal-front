import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  usePlacingBatch,
  type UsePlacingBatchParams
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/touch/usePlacingBatch';
import { toastStore } from '../../../../../../src/shared/toast/toastStore';

const BED = { id: 'bed-1', name: 'B1' };
const LOST = /^Los cultivos que ibas a colocar cambiaron/;
const LETTUCE = { id: 'crop-1', bedId: BED.id, commonName: 'Lechuga' };
const CHARD = { id: 'crop-2', bedId: BED.id, commonName: 'Acelga' };

type Crop = typeof LETTUCE;

interface Situation {
  readonly marks?: readonly Crop[];
  readonly placed?: readonly Crop[];
  readonly unplaced?: readonly Crop[];
  readonly isReadyToPlace?: boolean;
}

function renderBatch(initial: Situation) {
  const clearSelection = vi.fn();
  const onFinish = vi.fn();
  const paramsOf = ({
    marks = [],
    placed = [],
    unplaced = [],
    isReadyToPlace = true
  }: Situation) =>
    ({
      beds: [BED],
      isReadyToPlace,
      onFinish,
      placement: {
        selectedUnplacedCrops: marks,
        effectiveCropsByBed: new Map([[BED.id, placed]]),
        effectiveUnplacedByBed: new Map([[BED.id, unplaced]]),
        clearSelection
      }
    }) as unknown as UsePlacingBatchParams;
  const { result, rerender } = renderHook(usePlacingBatch, {
    initialProps: paramsOf(initial)
  });
  return {
    view: () => result.current.view,
    change: (situation: Situation) => rerender(paramsOf(situation)),
    clearSelection,
    onFinish
  };
}

function lostNotices() {
  return toastStore.getSnapshot().filter(({ message }) => LOST.test(message));
}

const BOTH = [LETTUCE, CHARD];

describe('usePlacingBatch', () => {
  afterEach(() => toastStore.clearToasts());

  it('waits while the crops are still being chosen', () => {
    const { view } = renderBatch({
      marks: BOTH,
      unplaced: BOTH,
      isReadyToPlace: false
    });

    expect(view()).toBeNull();
  });

  it('counts the crops placed from the first ones', () => {
    const { view, change } = renderBatch({ marks: BOTH, unplaced: BOTH });
    expect(view()).toMatchObject({
      bedName: 'B1',
      placed: 0,
      remaining: 2,
      plantNames: ['Lechuga', 'Acelga']
    });

    change({ marks: [CHARD], placed: [LETTUCE], unplaced: [CHARD] });

    expect(view()).toMatchObject({
      placed: 1,
      remaining: 1,
      plantNames: ['Acelga']
    });
  });

  it('ends once without a notice after the last crop', () => {
    const { view, change, clearSelection, onFinish } = renderBatch({
      marks: [LETTUCE],
      unplaced: [LETTUCE]
    });

    change({ placed: [LETTUCE], isReadyToPlace: false });
    change({ placed: [LETTUCE], isReadyToPlace: false });

    expect(view()).toBeNull();
    expect(clearSelection).toHaveBeenCalledOnce();
    expect(onFinish).toHaveBeenCalledOnce();
    expect(lostNotices()).toHaveLength(0);
  });

  it('says that the crops are no longer there', () => {
    const { view, change } = renderBatch({
      marks: [LETTUCE],
      unplaced: [LETTUCE]
    });

    change({ isReadyToPlace: false });

    expect(view()).toBeNull();
    expect(lostNotices()).toHaveLength(1);
  });
});
