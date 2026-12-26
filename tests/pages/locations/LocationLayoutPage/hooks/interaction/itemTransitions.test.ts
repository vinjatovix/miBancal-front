import { describe, expect, it } from 'vitest';

import {
  ITEM_KINDS,
  LAYOUT_MODES
} from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { PLANTING_TOOLS } from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import { INTERACTION_EVENTS } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  buildBedRotationState,
  buildBrushState,
  buildItemDragState,
  buildPositionState,
  buildReadState
} from '../../../../../fixtures/layoutInteractionFixtures';
import {
  buildBedRotationGesture,
  buildItemDragGesture
} from '../../../../../fixtures/interactionGestureFixtures';

const BED = { kind: ITEM_KINDS.bed, id: 'bed-1' } as const;
const GREENHOUSE = { kind: ITEM_KINDS.greenhouse, id: 'greenhouse-1' } as const;
const NO_IDS: ReadonlySet<string> = new Set();

const GESTURES = [
  ['dragging a bed', buildItemDragState(BED), BED],
  ['dragging a greenhouse', buildItemDragState(GREENHOUSE), GREENHOUSE],
  ['rotating a bed', buildBedRotationState(BED), BED]
] as const;

describe('starting an item gesture', () => {
  it.each([
    ['nothing selected', buildPositionState()],
    ['a bed selected', buildPositionState({ item: BED })],
    ['a greenhouse selected', buildPositionState({ item: GREENHOUSE })],
    ['the plan in read mode', buildReadState()]
  ])('selects and drags the pressed item with %s', (_situation, state) => {
    for (const item of [BED, GREENHOUSE]) {
      expect(
        reduceInteraction(state, {
          type: INTERACTION_EVENTS.itemGestureStarted,
          item,
          gesture: buildItemDragGesture(item.id)
        })
      ).toEqual(buildItemDragState(item));
    }
  });

  it('rotates the selected bed', () => {
    expect(
      reduceInteraction(buildPositionState({ item: BED }), {
        type: INTERACTION_EVENTS.itemGestureStarted,
        item: BED,
        gesture: buildBedRotationGesture()
      })
    ).toEqual(buildBedRotationState(BED));
  });

  it('remembers the sowing tool when dragging from read mode', () => {
    const next = reduceInteraction(
      buildReadState({ sowingTool: PLANTING_TOOLS.select }),
      {
        type: INTERACTION_EVENTS.itemGestureStarted,
        item: BED,
        gesture: buildItemDragGesture()
      }
    );

    expect(next.activity).toMatchObject({
      sowingTool: PLANTING_TOOLS.select
    });
  });

  it('is ignored while sowing', () => {
    const state = buildBrushState();

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.itemGestureStarted,
        item: BED,
        gesture: buildItemDragGesture()
      })
    ).toBe(state);
  });
});

describe('finishing an item gesture', () => {
  it.each(GESTURES)(
    'rests with the item selected after %s',
    (_gesture, state, item) => {
      for (const type of [
        INTERACTION_EVENTS.itemGestureEnded,
        INTERACTION_EVENTS.gestureCancelled
      ]) {
        expect(reduceInteraction(state, { type })).toEqual(
          buildPositionState({ item })
        );
      }
    }
  );

  it.each([
    INTERACTION_EVENTS.itemGestureEnded,
    INTERACTION_EVENTS.gestureCancelled
  ])('returns the same state on %s without a gesture', (type) => {
    const state = buildPositionState({ item: BED });

    expect(reduceInteraction(state, { type })).toBe(state);
  });

  it.each(GESTURES)(
    'drops the gesture when the mode changes while %s',
    (_gesture, state, item) => {
      const read = reduceInteraction(state, {
        type: INTERACTION_EVENTS.modeChanged,
        mode: LAYOUT_MODES.read
      });
      const sowing = reduceInteraction(state, {
        type: INTERACTION_EVENTS.modeChanged,
        mode: LAYOUT_MODES.plants
      });

      expect(read).toEqual(buildReadState({ item }));
      expect(sowing).toEqual(buildBrushState({ item }));
    }
  );

  it('drops the gesture when another item is selected', () => {
    expect(
      reduceInteraction(buildItemDragState(BED), {
        type: INTERACTION_EVENTS.itemSelected,
        item: GREENHOUSE
      })
    ).toEqual(buildPositionState({ item: GREENHOUSE }));
  });

  it('keeps the gesture when its own item is selected again', () => {
    const state = buildItemDragState(BED);

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.itemSelected,
        item: { ...BED }
      })
    ).toBe(state);
  });
});

describe('losing the item', () => {
  it.each([
    ...GESTURES,
    ['a bed is selected', buildPositionState({ item: BED }), BED],
    [
      'a greenhouse is selected',
      buildPositionState({ item: GREENHOUSE }),
      GREENHOUSE
    ]
  ] as const)('leaves nothing selected while %s', (_situation, state, item) => {
    const isBed = item.kind === ITEM_KINDS.bed;

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.elementsLost,
        bedIds: isBed ? new Set([item.id]) : NO_IDS,
        greenhouseIds: isBed ? NO_IDS : new Set([item.id]),
        cropIds: NO_IDS
      })
    ).toEqual(buildPositionState());
  });

  it('keeps the gesture when another bed is lost', () => {
    const state = buildItemDragState(BED);

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.elementsLost,
        bedIds: new Set(['bed-2']),
        greenhouseIds: new Set([BED.id]),
        cropIds: NO_IDS
      })
    ).toBe(state);
  });
});
