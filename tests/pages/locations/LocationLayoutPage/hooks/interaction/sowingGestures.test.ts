import { describe, expect, it } from 'vitest';

import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import { SOWING_GESTURES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/gestureTypes';
import { sowingGestureOf } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { INTERACTION_EVENTS } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  buildBrushState,
  buildCropDragState,
  buildGroupDragState,
  buildMarqueeState,
  buildReadState,
  buildSelectState,
  buildStrokeState
} from '../../../../../fixtures/layoutInteractionFixtures';
import {
  buildCropDragGesture,
  buildGroupDragGesture,
  buildMarqueeGesture,
  buildStrokeGesture
} from '../../../../../fixtures/interactionGestureFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem();
const before: ReadonlySet<string> = new Set(['crop-1', 'crop-2']);
const during: ReadonlySet<string> = new Set(['crop-3']);

describe('starting a sowing gesture', () => {
  it.each([
    ['a marquee', buildMarqueeGesture()],
    ['a crop drag', buildGroupDragGesture()],
    ['a group drag', buildGroupDragGesture({ cropIds: before })]
  ])('starts %s with the select tool', (_name, gesture) => {
    const state = buildSelectState({ plant, selectedCropIds: before });

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.sowingGestureStarted,
        gesture
      })
    ).toEqual(buildSelectState({ plant, selectedCropIds: before, gesture }));
  });

  it('starts a crop drag with the brush', () => {
    const gesture = buildCropDragGesture();

    expect(
      reduceInteraction(buildBrushState({ plant }), {
        type: INTERACTION_EVENTS.sowingGestureStarted,
        gesture
      })
    ).toEqual(buildCropDragState({ plant, gesture }));
  });

  it('starts a crop drag with the single sowing tool', () => {
    const gesture = buildCropDragGesture();
    const single = reduceInteraction(buildBrushState({ plant }), {
      type: INTERACTION_EVENTS.plantSingleChosen
    });

    expect(
      sowingGestureOf(
        reduceInteraction(single, {
          type: INTERACTION_EVENTS.sowingGestureStarted,
          gesture
        })
      )
    ).toEqual(gesture);
  });

  it('strokes with the plant of the event', () => {
    const gesture = buildStrokeGesture();

    expect(
      reduceInteraction(buildBrushState({ selectedCropIds: before }), {
        type: INTERACTION_EVENTS.sowingGestureStarted,
        gesture,
        plant
      })
    ).toEqual(buildStrokeState({ plant, gesture, selectedCropIds: before }));
  });

  it.each([
    ['a marquee with the brush', buildBrushState(), buildMarqueeGesture()],
    [
      'a crop drag with the select tool',
      buildSelectState(),
      buildCropDragGesture()
    ],
    ['a marquee in read mode', buildReadState(), buildMarqueeGesture()]
  ])('ignores %s', (_gesture, state, gesture) => {
    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.sowingGestureStarted,
        gesture
      })
    ).toBe(state);
  });

  it('ignores a stroke with the select tool', () => {
    const state = buildSelectState();

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.sowingGestureStarted,
        gesture: buildStrokeGesture(),
        plant
      })
    ).toBe(state);
  });
});

describe('during a sowing gesture', () => {
  const current = { x: 40, y: 50 };

  it('moves the end of a marquee and of a stroke', () => {
    expect(
      reduceInteraction(buildMarqueeState(), {
        type: INTERACTION_EVENTS.sowingGestureMoved,
        kind: SOWING_GESTURES.marquee,
        current
      })
    ).toEqual(buildMarqueeState({ gesture: buildMarqueeGesture({ current }) }));
    expect(
      reduceInteraction(buildStrokeState({ plant }), {
        type: INTERACTION_EVENTS.sowingGestureMoved,
        kind: SOWING_GESTURES.stroke,
        current
      })
    ).toEqual(
      buildStrokeState({ plant, gesture: buildStrokeGesture({ current }) })
    );
  });

  it('moves the displacement of a group', () => {
    expect(
      reduceInteraction(buildGroupDragState(), {
        type: INTERACTION_EVENTS.sowingGestureMoved,
        kind: SOWING_GESTURES.groupDrag,
        displacement: current
      })
    ).toEqual(
      buildGroupDragState({
        gesture: buildGroupDragGesture({ displacement: current })
      })
    );
  });

  it.each([
    ['the select tool at rest', buildSelectState()],
    ['the brush at rest', buildBrushState({ plant })],
    ['read mode', buildReadState()],
    ['a group drag', buildGroupDragState()]
  ])('ignores a late marquee or stroke move with %s', (_situation, state) => {
    for (const kind of [SOWING_GESTURES.marquee, SOWING_GESTURES.stroke]) {
      expect(
        reduceInteraction(state, {
          type: INTERACTION_EVENTS.sowingGestureMoved,
          kind,
          current
        })
      ).toBe(state);
    }
  });

  it('changes the selection and keeps the marquee and the crop drag', () => {
    const event = { type: INTERACTION_EVENTS.cropsSelected, ids: during };

    expect(reduceInteraction(buildMarqueeState(), event)).toEqual(
      buildMarqueeState({ selectedCropIds: during })
    );
    expect(reduceInteraction(buildCropDragState(), event)).toEqual(
      buildCropDragState({ selectedCropIds: during })
    );
  });
});
