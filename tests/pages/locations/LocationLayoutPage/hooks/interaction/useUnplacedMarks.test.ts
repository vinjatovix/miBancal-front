import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { selectedCropIdsOf } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import type { LayoutInteractionState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { bedIdByCropOf } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/oneBedSelection';
import { useLayoutInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useLostElements } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLostElements';
import { useUnplacedMarks } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useUnplacedMarks';
import {
  buildBrushState,
  buildCropsSelected,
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
      useUnplacedMarks({
        interaction,
        isSettled,
        unplacedByBed,
        bedIdByCrop: bedIdByCropOf(unplacedByBed)
      });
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

  it('does not bring back a crop lost in the same refresh', () => {
    const settled = {
      unplacedByBed: new Map(),
      bedIdByCrop: new Map([
        ['stays', 'bed-1'],
        ['loses-its-place', 'bed-1'],
        ['changes-bed', 'bed-1']
      ])
    };
    const { result, rerender } = renderHook(
      ({ unplacedByBed, bedIdByCrop }: typeof settled) => {
        const interaction = useLayoutInteraction(
          buildSelectState({
            selectedCropIds: new Set(settled.bedIdByCrop.keys())
          })
        );
        useLostElements({
          interaction,
          isSettled: true,
          present: {
            bedIds: new Set(['bed-1', 'bed-2']),
            greenhouseIds: new Set(),
            bedIdByCrop
          }
        });
        useUnplacedMarks({
          interaction,
          isSettled: true,
          unplacedByBed,
          bedIdByCrop
        });
        return interaction;
      },
      { initialProps: settled }
    );

    rerender({
      unplacedByBed: new Map([['bed-1', [{ id: 'loses-its-place' }]]]),
      bedIdByCrop: new Map([...settled.bedIdByCrop, ['changes-bed', 'bed-2']])
    });

    expect(selectedCropIdsOf(result.current.state)).toEqual(new Set(['stays']));
  });

  it('keeps the crop marked in another bed with the brush', () => {
    const { result } = setUp(
      buildBrushState({ selectedCropIds: new Set(['first']) }),
      BOTH
    );
    act(() => result.current.dispatch(buildCropsSelected(new Set(['second']))));

    expect(selectedCropIdsOf(result.current.state)).toEqual(
      new Set(['second'])
    );
  });
});
