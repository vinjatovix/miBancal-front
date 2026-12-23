import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  placeOneWorkOf,
  selectedCropIdsOf
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { ITEM_KINDS } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { type LayoutInteractionState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import type { PresentElements } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/lostElements';
import { useLayoutInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useLostElements } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLostElements';
import {
  buildPlaceOneState,
  buildPositionState,
  buildSelectState
} from '../../../../../fixtures/layoutInteractionFixtures';

const NOTHING_SELECTED = { kind: ITEM_KINDS.none };

function present(overrides: Partial<PresentElements> = {}): PresentElements {
  return {
    bedIds: new Set(['bed-1']),
    greenhouseIds: new Set(['greenhouse-1']),
    cropIds: new Set(['crop-1', 'crop-2']),
    ...overrides
  };
}

interface Refresh {
  readonly present?: PresentElements;
  readonly isSettled?: boolean;
  readonly placeableCropIds?: ReadonlySet<string>;
}

function setUp(initialState: LayoutInteractionState) {
  const { result, rerender } = renderHook(
    ({
      present: elements = present(),
      isSettled = true,
      placeableCropIds = new Set(['crop-1'])
    }: Refresh) => {
      const interaction = useLayoutInteraction(initialState);
      useLostElements({
        interaction,
        isSettled,
        present: elements,
        placeableCropIds
      });
      return interaction;
    },
    { initialProps: {} }
  );
  return { result, rerender };
}

const bedSelected = buildPositionState({
  item: { kind: ITEM_KINDS.bed, id: 'bed-1' }
});
const cropsSelected = buildSelectState({
  selectedCropIds: new Set(['crop-1', 'crop-2'])
});
const WITHOUT_FIRST_CROP = present({ cropIds: new Set(['crop-2']) });

describe('useLostElements', () => {
  it('drops a bed removed by a refresh', () => {
    const { result, rerender } = setUp(bedSelected);

    rerender({ present: present({ bedIds: new Set() }) });

    expect(result.current.state.item).toEqual(NOTHING_SELECTED);
  });

  it('drops a greenhouse removed by a refresh', () => {
    const { result, rerender } = setUp(
      buildPositionState({
        item: { kind: ITEM_KINDS.greenhouse, id: 'greenhouse-1' }
      })
    );

    rerender({ present: present({ greenhouseIds: new Set() }) });

    expect(result.current.state.item).toEqual(NOTHING_SELECTED);
  });

  it('drops a crop removed by a refresh', () => {
    const { result, rerender } = setUp(cropsSelected);

    rerender({ present: WITHOUT_FIRST_CROP });

    expect(selectedCropIdsOf(result.current.state)).toEqual(
      new Set(['crop-2'])
    );
  });

  it('ignores missing elements until the data settles', () => {
    const { result, rerender } = setUp(cropsSelected);

    rerender({ present: WITHOUT_FIRST_CROP, isSettled: false });
    expect(result.current.state).toBe(cropsSelected);

    rerender({});
    expect(result.current.state).toBe(cropsSelected);
  });

  it('compares with the last settled elements after a save', () => {
    const { result, rerender } = setUp(cropsSelected);

    rerender({ present: present({ cropIds: new Set() }), isSettled: false });
    rerender({ present: WITHOUT_FIRST_CROP });

    expect(selectedCropIdsOf(result.current.state)).toEqual(
      new Set(['crop-2'])
    );
  });

  it('keeps a new bed selected before the refresh brings it', () => {
    const state = buildPositionState({
      item: { kind: ITEM_KINDS.bed, id: 'bed-2' }
    });
    const { result, rerender } = setUp(state);

    rerender({ present: present({ greenhouseIds: new Set() }) });
    expect(result.current.state).toBe(state);

    rerender({ present: present({ bedIds: new Set(['bed-1', 'bed-2']) }) });
    expect(result.current.state).toBe(state);
  });

  it('ends the placement of a crop that gets placed', () => {
    const { result, rerender } = setUp(buildPlaceOneState());
    expect(placeOneWorkOf(result.current.state)?.cropId).toBe('crop-1');

    rerender({ placeableCropIds: new Set() });

    expect(placeOneWorkOf(result.current.state)).toBeNull();
  });

  it('keeps the placement while the crops are not settled', () => {
    const { result, rerender } = setUp(buildPlaceOneState());

    rerender({ placeableCropIds: new Set(), isSettled: false });
    expect(placeOneWorkOf(result.current.state)?.cropId).toBe('crop-1');

    rerender({});
    expect(placeOneWorkOf(result.current.state)?.cropId).toBe('crop-1');
  });
});
