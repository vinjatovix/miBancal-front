import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ITEM_KINDS } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { selectedCropIdsOf } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionState
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { useLayoutInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useUnplacedMarks } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useUnplacedMarks';
import {
  buildBrushState,
  buildSelectState
} from '../../../../../fixtures/layoutInteractionFixtures';

type BedCrops = readonly [string, readonly { readonly id: string }[]];

const FIRST: BedCrops = ['bed-1', [{ id: 'first' }]];
const SECOND: BedCrops = ['bed-2', [{ id: 'second' }]];
const selectedCropIds = new Set(['placed', 'first', 'second']);

interface Refresh {
  readonly isSettled?: boolean;
  readonly unplacedByBed?: ReadonlyMap<
    string,
    readonly { readonly id: string }[]
  >;
}

function setUp(state: LayoutInteractionState, initialProps: Refresh = {}) {
  return renderHook(
    ({ isSettled = true, unplacedByBed = new Map([FIRST]) }: Refresh) => {
      const interaction = useLayoutInteraction(state);
      useUnplacedMarks({ interaction, isSettled, unplacedByBed });
      return interaction;
    },
    { initialProps }
  );
}

const BOTH = { unplacedByBed: new Map([FIRST, SECOND]) };

describe('useUnplacedMarks', () => {
  it('keeps the crops of one bed marked with the brush', () => {
    const state = buildBrushState({ selectedCropIds });

    expect(setUp(state).result.current.state).toBe(state);
  });

  it('leaves only the placed crops selected with the select tool', () => {
    const { result } = setUp(buildSelectState({ selectedCropIds }), BOTH);

    expect(selectedCropIdsOf(result.current.state)).toEqual(
      new Set(['placed'])
    );
  });

  it('waits until the data settles', () => {
    const state = buildSelectState({ selectedCropIds });
    const { result, rerender } = setUp(state, { ...BOTH, isSettled: false });
    expect(result.current.state).toBe(state);

    rerender(BOTH);

    expect(selectedCropIdsOf(result.current.state)).toEqual(
      new Set(['placed'])
    );
  });

  it('keeps the bed that already had marks when crops of another return', () => {
    const { result, rerender } = setUp(buildBrushState({ selectedCropIds }), {
      unplacedByBed: new Map([SECOND])
    });

    rerender(BOTH);

    expect(selectedCropIdsOf(result.current.state)).toEqual(
      new Set(['placed', 'second'])
    );
  });

  it('keeps the active bed when crops of two beds return at once', () => {
    const { result, rerender } = setUp(
      buildBrushState({
        item: { kind: ITEM_KINDS.bed, id: 'bed-2' },
        selectedCropIds
      }),
      { unplacedByBed: new Map() }
    );

    rerender(BOTH);

    expect(selectedCropIdsOf(result.current.state)).toEqual(
      new Set(['placed', 'second'])
    );
  });

  it('forgets the bed when its marks go', () => {
    const { result } = setUp(
      buildBrushState({ selectedCropIds: new Set(['first']) }),
      BOTH
    );
    act(() =>
      result.current.dispatch({
        type: INTERACTION_EVENTS.cropsSelected,
        ids: new Set(['second'])
      })
    );

    expect(selectedCropIdsOf(result.current.state)).toEqual(
      new Set(['second'])
    );
  });
});
