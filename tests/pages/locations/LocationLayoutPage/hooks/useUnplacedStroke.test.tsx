import { act } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { unplacedStrokeOf } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { INTERACTION_EVENTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  TOAST_VARIANTS,
  toastStore
} from '../../../../../src/shared/toast/toastStore';
import {
  BRUSH_PATTERNS,
  type BrushCandidatePosition
} from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import {
  buildBrushState,
  buildReadState,
  buildSelectState,
  buildTransplantState
} from '../../../../fixtures/layoutInteractionFixtures';
import {
  STROKE_BED,
  STROKE_SEEDBED
} from '../../../../fixtures/placeManyFixtures';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import {
  OTHER_CROP,
  setUpUnplacedStroke
} from '../../../../test-utils/unplacedStrokeHarness';

type Hook = ReturnType<typeof setUpUnplacedStroke>['result'];

const SIX_CROPS = [1, 2, 3, 4, 5, 6].map((index) => `crop-${index}`);
const marked = { selectedCropIds: new Set(SIX_CROPS) };

function candidatesOf(result: Hook): readonly BrushCandidatePosition[] {
  return result.current.unplacedStroke.preview?.candidates ?? [];
}

function strokeOf(result: Hook) {
  return unplacedStrokeOf(result.current.interaction.state);
}

function existingAt(x: number, bedId = STROKE_BED.id) {
  return buildCropPlacementItem({
    id: 'existing',
    bedId,
    position: { x, y: 50 },
    vitalRadius: 5
  });
}

afterEach(() => act(() => toastStore.clearToasts()));

describe('useUnplacedStroke activity', () => {
  it.each([
    ['the brush and marked crops', buildBrushState(marked), true],
    ['no marked crops', buildBrushState(), false],
    [
      'a chosen plant',
      buildBrushState({ ...marked, plant: buildPlantListItem() }),
      false
    ],
    ['the select tool', buildSelectState(marked), false],
    ['a transplant', buildTransplantState(marked), false],
    ['another mode', buildReadState(), false]
  ])('with %s', (_situation, state, isActive) => {
    const { result } = setUpUnplacedStroke({ state });

    expect(result.current.unplacedStroke.isActive).toBe(isActive);
  });
});

describe('useUnplacedStroke placing the crops', () => {
  it('places every crop at once', () => {
    const { result, down, move, up, placeUnplaced } = setUpUnplacedStroke();
    down(10);
    move(190);

    up();

    expect(placeUnplaced).toHaveBeenCalledExactlyOnceWith(
      SIX_CROPS.map((cropId, index) => ({
        cropId,
        position: { x: 10 + 11 * index, y: 50 }
      }))
    );
    expect(strokeOf(result)).toBeNull();
    expect(result.current.unplacedStroke.isActive).toBe(false);
  });

  it('places the marked crops of the active bed, in list order', () => {
    const { result, down, move, up, placeUnplaced } = setUpUnplacedStroke({
      state: buildBrushState({
        selectedCropIds: new Set(['crop-5', 'gone', 'crop-2'])
      })
    });
    down(10);
    move(190);
    expect(strokeOf(result)?.cropIds).toEqual(new Set(['crop-2', 'crop-5']));

    up();

    expect(placeUnplaced.mock.calls[0][0].map(({ cropId }) => cropId)).toEqual([
      'crop-2',
      'crop-5'
    ]);
  });

  it('places the free positions of the preview', () => {
    const { result, down, move, up, placeUnplaced } = setUpUnplacedStroke({
      placed: [existingAt(21)]
    });
    down(10);
    move(190);
    const free = candidatesOf(result)
      .filter(({ isValid }) => isValid)
      .map(({ position }) => position);

    up();

    expect(free).toHaveLength(6);
    expect(
      placeUnplaced.mock.calls[0][0].map(({ position }) => position)
    ).toEqual(free);
  });

  it.each([
    [BRUSH_PATTERNS.individual, 1],
    [BRUSH_PATTERNS.singleRow, 1],
    [BRUSH_PATTERNS.doubleRow, 2],
    [BRUSH_PATTERNS.staggeredTriangle, 1]
  ])('places with a tap of %s %i of six crops', (pattern, expected) => {
    const { down, up, placeUnplaced } = setUpUnplacedStroke({ pattern });
    down(50);

    up();

    expect(placeUnplaced.mock.calls[0][0]).toHaveLength(expected);
  });

  it('ignores a press outside the active bed', () => {
    const { result, down } = setUpUnplacedStroke();

    down(500);
    down(50, 250);

    expect(strokeOf(result)).toBeNull();
    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('tells which bed the marked crops belong to instead of starting', () => {
    const { result, down, hover } = setUpUnplacedStroke({
      state: buildBrushState({ selectedCropIds: new Set([OTHER_CROP.id]) })
    });
    hover(50);
    expect(result.current.unplacedStroke.preview).toBeNull();

    down(50);

    expect(strokeOf(result)).toBeNull();
    expect(toastStore.getSnapshot()).toMatchObject([
      {
        message:
          'Los cultivos marcados son de otro bancal: Bancal 2. Traza allí para colocarlos.',
        variant: TOAST_VARIANTS.warning
      }
    ]);
  });

  it('does nothing on release without a stroke', () => {
    const { hover, up, placeUnplaced } = setUpUnplacedStroke();
    hover(50);

    up();

    expect(placeUnplaced).not.toHaveBeenCalled();
  });
});

describe('useUnplacedStroke preview', () => {
  it('gives each candidate its own radius and marks the conflicts', () => {
    const { result, down, move } = setUpUnplacedStroke({
      radii: [5, 10],
      placed: [existingAt(26)]
    });

    down(10);
    move(190);

    expect(
      candidatesOf(result).map(({ position, vitalRadius, isValid }) => [
        position.x,
        vitalRadius,
        isValid
      ])
    ).toEqual([
      [10, 5, true],
      [47, 10, true],
      [26, 10, false]
    ]);
    expect(result.current.unplacedStroke.preview?.directrix).toMatchObject({
      start: { x: 10, y: 50 },
      end: { x: 190, y: 50 }
    });
  });

  it.each([STROKE_BED, STROKE_SEEDBED])(
    'gives each candidate a unique index in a $bedType',
    (bed) => {
      const { result, down } = setUpUnplacedStroke({
        bed,
        placed: [existingAt(50)],
        pattern: BRUSH_PATTERNS.doubleRow
      });
      down(50);

      const candidates = candidatesOf(result);
      const indexes = candidates.map(({ itemIndex }) => itemIndex);
      expect(candidates.some(({ isValid }) => !isValid)).toBe(true);
      expect(new Set(indexes).size).toBe(candidates.length);
    }
  );

  it('shows on hover what a tap would place', () => {
    const hovered = setUpUnplacedStroke();
    const tapped = setUpUnplacedStroke();

    hovered.hover(50);
    tapped.down(50);

    expect(candidatesOf(hovered.result)).toHaveLength(1);
    expect(hovered.result.current.unplacedStroke.preview).toEqual(
      tapped.result.current.unplacedStroke.preview
    );
  });

  it('forgets the hover when it stops being active', () => {
    const { result, hover } = setUpUnplacedStroke();
    const { dispatch } = result.current.interaction;
    hover(50);
    act(() => dispatch({ type: INTERACTION_EVENTS.selectToolChosen }));

    act(() => dispatch({ type: INTERACTION_EVENTS.brushSelected }));

    expect(result.current.unplacedStroke.isActive).toBe(true);
    expect(result.current.unplacedStroke.preview).toBeNull();
  });
});
