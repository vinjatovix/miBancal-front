import { describe, expect, it } from 'vitest';

import { LAYOUT_MODES } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { PLANTING_TOOLS } from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import { INTERACTION_EVENTS } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  buildBrushState,
  buildCropDragState,
  buildGroupDragState,
  buildMarqueeState,
  buildSelectState,
  buildStrokeState
} from '../../../../../fixtures/layoutInteractionFixtures';
import {
  buildCropDragGesture,
  buildGroupDragGesture,
  buildMarqueeGesture
} from '../../../../../fixtures/interactionGestureFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem();
const NO_IDS: ReadonlySet<string> = new Set();
const before: ReadonlySet<string> = new Set(['crop-1', 'crop-2']);
const during: ReadonlySet<string> = new Set(['crop-3']);

const RESTORING_GESTURES = [
  [
    'a marquee',
    buildMarqueeState({
      plant,
      selectedCropIds: during,
      gesture: buildMarqueeGesture({ previousSelection: before })
    }),
    buildSelectState({ plant, selectedCropIds: before })
  ],
  [
    'a pressed crop drag',
    buildGroupDragState({
      selectedCropIds: during,
      gesture: buildGroupDragGesture({
        cropIds: during,
        previousSelection: before
      })
    }),
    buildSelectState({ selectedCropIds: before })
  ],
  [
    'a group drag',
    buildGroupDragState({
      selectedCropIds: before,
      gesture: buildGroupDragGesture({
        cropIds: before,
        previousSelection: before
      })
    }),
    buildSelectState({ selectedCropIds: before })
  ],
  [
    'a crop drag with the brush',
    buildCropDragState({
      plant,
      selectedCropIds: during,
      gesture: buildCropDragGesture({
        cropId: 'crop-3',
        previousSelection: before
      })
    }),
    buildBrushState({ plant, selectedCropIds: before })
  ]
] as const;

const EVERY_GESTURE = [
  ...RESTORING_GESTURES.map(([name, state]) => [name, state] as const),
  ['a stroke', buildStrokeState({ plant })] as const
];

function lost(bedIds: readonly string[], cropIds: readonly string[] = []) {
  return {
    type: INTERACTION_EVENTS.elementsLost,
    bedIds: new Set(bedIds),
    greenhouseIds: NO_IDS,
    cropIds: new Set(cropIds)
  } as const;
}

describe('finishing a sowing gesture', () => {
  it.each(RESTORING_GESTURES)(
    'restores the previous selection when %s is cancelled',
    (_gesture, state, restored) => {
      expect(
        reduceInteraction(state, { type: INTERACTION_EVENTS.gestureCancelled })
      ).toEqual(restored);
    }
  );

  it('keeps the selection when a stroke is cancelled', () => {
    expect(
      reduceInteraction(buildStrokeState({ plant, selectedCropIds: before }), {
        type: INTERACTION_EVENTS.gestureCancelled
      })
    ).toEqual(buildBrushState({ plant, selectedCropIds: before }));
  });

  it('keeps the new selection when a marquee is released', () => {
    expect(
      reduceInteraction(buildMarqueeState({ selectedCropIds: during }), {
        type: INTERACTION_EVENTS.sowingGestureEnded
      })
    ).toEqual(buildSelectState({ selectedCropIds: during }));
  });

  it.each([
    INTERACTION_EVENTS.sowingGestureEnded,
    INTERACTION_EVENTS.gestureCancelled
  ])('returns the same state on %s without a gesture', (type) => {
    const state = buildSelectState({ selectedCropIds: before });

    expect(reduceInteraction(state, { type })).toBe(state);
  });

  it.each(EVERY_GESTURE)('drops %s when a tool is chosen', (_name, state) => {
    expect(
      reduceInteraction(state, { type: INTERACTION_EVENTS.selectToolChosen })
        .activity
    ).toMatchObject({ work: { kind: PLANTING_TOOLS.select, gesture: null } });
    expect(
      reduceInteraction(state, { type: INTERACTION_EVENTS.brushSelected })
        .activity
    ).toMatchObject({ work: { kind: PLANTING_TOOLS.brush, gesture: null } });
  });

  it.each(EVERY_GESTURE)('drops %s when the mode changes', (_name, state) => {
    const back = [LAYOUT_MODES.read, LAYOUT_MODES.plants].reduce(
      (current, mode) =>
        reduceInteraction(current, {
          type: INTERACTION_EVENTS.modeChanged,
          mode
        }),
      state
    );

    expect(back.activity).toMatchObject({
      selectedCropIds: NO_IDS,
      work: { plant: null, gesture: null }
    });
  });
});

describe('losing elements while sowing', () => {
  it('ends the stroke when its bed is lost and keeps the plant', () => {
    expect(
      reduceInteraction(buildStrokeState({ plant }), lost(['bed-1']))
    ).toEqual(buildBrushState({ plant }));
  });

  it('keeps the rest of the selection when part of it is lost', () => {
    expect(
      reduceInteraction(
        buildSelectState({ selectedCropIds: before }),
        lost([], ['crop-1'])
      )
    ).toEqual(buildSelectState({ selectedCropIds: new Set(['crop-2']) }));
  });

  it.each(RESTORING_GESTURES.slice(0, 3))(
    'ends %s without the lost crop when its bed is lost',
    (_gesture, state, restored) => {
      const next = reduceInteraction(state, lost(['bed-1'], ['crop-1']));

      expect(next).toEqual({
        ...restored,
        activity: {
          ...restored.activity,
          selectedCropIds: new Set(['crop-2'])
        }
      });
    }
  );

  it.each([RESTORING_GESTURES[0], RESTORING_GESTURES[2]])(
    'ends %s when only one of its crops is lost',
    (_gesture, state, restored) => {
      expect(reduceInteraction(state, lost([], ['crop-1']))).toEqual({
        ...restored,
        activity: {
          ...restored.activity,
          selectedCropIds: new Set(['crop-2'])
        }
      });
    }
  );

  it('ends the crop drag without selection when its crop is lost', () => {
    const [, state] = RESTORING_GESTURES[3];

    expect(reduceInteraction(state, lost([], ['crop-3']))).toEqual(
      buildBrushState({ plant })
    );
  });

  it('does not bring a lost crop back when the drag is cancelled later', () => {
    const [, state] = RESTORING_GESTURES[3];
    const afterLoss = reduceInteraction(state, lost([], ['crop-1']));

    expect(
      reduceInteraction(afterLoss, {
        type: INTERACTION_EVENTS.gestureCancelled
      })
    ).toEqual(buildBrushState({ plant, selectedCropIds: new Set(['crop-2']) }));
  });

  it('returns the same state when nothing active is lost', () => {
    const [, state] = RESTORING_GESTURES[0];

    expect(reduceInteraction(state, lost(['bed-9'], ['crop-9']))).toBe(state);
  });
});
