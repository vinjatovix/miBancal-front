import { describe, expect, it } from 'vitest';

import { LAYOUT_MODES } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { SOWING_GESTURES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/gestureTypes';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionState
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildUnplacedStrokeGesture } from '../../../../../fixtures/interactionGestureFixtures';
import {
  buildBrushState,
  buildReadState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState,
  buildUnplacedStrokeState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem();
const selectedCropIds: ReadonlySet<string> = new Set(['crop-1', 'crop-2']);
const NO_IDS: ReadonlySet<string> = new Set();
const current = { x: 60, y: 50 };

const start = (state: LayoutInteractionState) =>
  reduceInteraction(state, {
    type: INTERACTION_EVENTS.sowingGestureStarted,
    gesture: buildUnplacedStrokeGesture()
  });

const move = (state: LayoutInteractionState) =>
  reduceInteraction(state, {
    type: INTERACTION_EVENTS.sowingGestureMoved,
    kind: SOWING_GESTURES.unplacedStroke,
    current
  });

const lose = (
  state: LayoutInteractionState,
  { bedIds = [], cropIds = [] }: { bedIds?: string[]; cropIds?: string[] }
) =>
  reduceInteraction(state, {
    type: INTERACTION_EVENTS.elementsLost,
    bedIds: new Set(bedIds),
    greenhouseIds: NO_IDS,
    cropIds: new Set(cropIds)
  });

describe('starting the stroke of marked crops', () => {
  it('starts with the brush and no plant', () => {
    expect(start(buildBrushState({ selectedCropIds }))).toEqual(
      buildUnplacedStrokeState()
    );
  });

  it.each([
    ['the select tool', buildSelectState({ selectedCropIds })],
    ['a chosen plant', buildBrushState({ plant, selectedCropIds })],
    ['a sowing stroke', buildStrokeState({ selectedCropIds })],
    ['another stroke of marked crops', buildUnplacedStrokeState()],
    ['a transplant', buildTransplantState({ selectedCropIds })],
    ['another mode', buildReadState()]
  ])('does not start with %s', (_situation, state) => {
    expect(start(state)).toBe(state);
  });
});

describe('moving the stroke of marked crops', () => {
  it('changes its last point', () => {
    expect(move(buildUnplacedStrokeState())).toEqual(
      buildUnplacedStrokeState({
        gesture: buildUnplacedStrokeGesture({ current })
      })
    );
  });

  it.each([
    ['at rest', buildBrushState({ selectedCropIds })],
    ['during a sowing stroke', buildStrokeState()],
    ['with the select tool', buildSelectState({ selectedCropIds })]
  ])('changes nothing %s', (_situation, state) => {
    expect(move(state)).toBe(state);
  });

  it('ignores the moves of a sowing stroke', () => {
    const state = buildUnplacedStrokeState();

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.sowingGestureMoved,
        kind: SOWING_GESTURES.stroke,
        current
      })
    ).toBe(state);
  });
});

describe('ending the stroke of marked crops', () => {
  it.each([
    INTERACTION_EVENTS.sowingGestureEnded,
    INTERACTION_EVENTS.gestureCancelled
  ])('keeps the selection on %s', (type) => {
    expect(reduceInteraction(buildUnplacedStrokeState(), { type })).toEqual(
      buildBrushState({ selectedCropIds })
    );
  });

  it('ends and keeps the selection when the bed is lost', () => {
    expect(lose(buildUnplacedStrokeState(), { bedIds: ['bed-1'] })).toEqual(
      buildBrushState({ selectedCropIds })
    );
  });

  it('ends and unmarks a lost crop', () => {
    expect(lose(buildUnplacedStrokeState(), { cropIds: ['crop-2'] })).toEqual(
      buildBrushState({ selectedCropIds: new Set(['crop-1']) })
    );
  });

  it('goes on when it loses other elements', () => {
    const state = buildUnplacedStrokeState();

    expect(lose(state, { bedIds: ['bed-9'], cropIds: ['crop-9'] })).toBe(state);
  });
});

describe('other choices during the stroke of marked crops', () => {
  it('ends with the select tool', () => {
    expect(
      reduceInteraction(buildUnplacedStrokeState(), {
        type: INTERACTION_EVENTS.selectToolChosen
      })
    ).toEqual(buildSelectState({ selectedCropIds }));
  });

  it('ends without selection when the mode changes', () => {
    expect(
      reduceInteraction(buildUnplacedStrokeState(), {
        type: INTERACTION_EVENTS.modeChanged,
        mode: LAYOUT_MODES.read
      })
    ).toEqual(buildReadState({ sowingTool: PLANTING_TOOLS.brush }));
  });

  it('goes on with a new pattern', () => {
    const brushPattern = BRUSH_PATTERNS.doubleRow;

    expect(
      reduceInteraction(buildUnplacedStrokeState(), {
        type: INTERACTION_EVENTS.patternChosen,
        pattern: brushPattern
      })
    ).toEqual(buildUnplacedStrokeState({ brushPattern }));
  });
});
