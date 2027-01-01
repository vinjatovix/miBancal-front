import { describe, expect, it } from 'vitest';

import { SOWING_GESTURES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/gestureTypes';
import {
  ITEM_KINDS,
  LAYOUT_MODES
} from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import {
  INITIAL_INTERACTION_STATE,
  reduceInteraction
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionEvent,
  type LayoutInteractionState
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  SAVE_PHASES,
  type SavePhase
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import {
  buildItemDragGesture,
  buildMarqueeGesture
} from '../../../../../fixtures/interactionGestureFixtures';
import {
  buildBrushState,
  buildPositionState,
  buildReadState,
  buildSelectState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';
import { TRANSPLANT_STAGES } from '../../../../../fixtures/transplantStageFixtures';

const BED = { kind: ITEM_KINDS.bed, id: 'bed-1' } as const;
const GREENHOUSE = { kind: ITEM_KINDS.greenhouse, id: 'greenhouse-1' } as const;
const NOTHING = { kind: ITEM_KINDS.none } as const;

function after(
  state: LayoutInteractionState,
  ...events: readonly LayoutInteractionEvent[]
): LayoutInteractionState {
  return events.reduce(reduceInteraction, state);
}

describe('reduceInteraction - initial state', () => {
  it('rests in read mode with the brush and the individual pattern', () => {
    expect(INITIAL_INTERACTION_STATE).toEqual(
      buildReadState({
        sowingTool: PLANTING_TOOLS.brush,
        brushPattern: BRUSH_PATTERNS.individual
      })
    );
  });
});

describe('reduceInteraction - mode', () => {
  it('keeps the selected item across the three modes', () => {
    const position = after(buildReadState({ item: BED }), {
      type: INTERACTION_EVENTS.modeChanged,
      mode: LAYOUT_MODES.position
    });
    const plants = after(position, {
      type: INTERACTION_EVENTS.modeChanged,
      mode: LAYOUT_MODES.plants
    });
    const read = after(plants, {
      type: INTERACTION_EVENTS.modeChanged,
      mode: LAYOUT_MODES.read
    });

    expect(position).toEqual(buildPositionState({ item: BED }));
    expect(plants).toEqual(buildBrushState({ item: BED }));
    expect(read).toEqual(buildReadState({ item: BED }));
  });

  it('enters sowing with the brush the first time', () => {
    const state = after(INITIAL_INTERACTION_STATE, {
      type: INTERACTION_EVENTS.modeChanged,
      mode: LAYOUT_MODES.plants
    });

    expect(state).toEqual(buildBrushState());
  });

  it('returns to sowing with the select tool after using it', () => {
    const state = after(
      buildSelectState(),
      { type: INTERACTION_EVENTS.modeChanged, mode: LAYOUT_MODES.read },
      { type: INTERACTION_EVENTS.modeChanged, mode: LAYOUT_MODES.position },
      { type: INTERACTION_EVENTS.modeChanged, mode: LAYOUT_MODES.plants }
    );

    expect(state).toEqual(buildSelectState());
  });

  it('releases the plant and the selection when leaving sowing and keeps the pattern', () => {
    const state = after(
      buildBrushState({
        brushPattern: BRUSH_PATTERNS.doubleRow,
        plant: buildPlantListItem(),
        selectedCropIds: new Set(['crop-1'])
      }),
      { type: INTERACTION_EVENTS.modeChanged, mode: LAYOUT_MODES.read },
      { type: INTERACTION_EVENTS.modeChanged, mode: LAYOUT_MODES.plants }
    );

    expect(state).toEqual(
      buildBrushState({ brushPattern: BRUSH_PATTERNS.doubleRow })
    );
  });

  it.each([
    [LAYOUT_MODES.read, buildReadState()],
    [LAYOUT_MODES.position, buildPositionState()],
    [
      LAYOUT_MODES.plants,
      buildSelectState({ selectedCropIds: new Set(['crop-1']) })
    ]
  ] as const)('ignores a change to the current mode %s', (mode, state) => {
    expect(
      reduceInteraction(state, { type: INTERACTION_EVENTS.modeChanged, mode })
    ).toBe(state);
  });
});

describe('reduceInteraction - item', () => {
  it('replaces a bed with a greenhouse and a greenhouse with a bed', () => {
    const greenhouse = after(buildPositionState({ item: BED }), {
      type: INTERACTION_EVENTS.itemSelected,
      item: GREENHOUSE
    });
    const bed = after(greenhouse, {
      type: INTERACTION_EVENTS.itemSelected,
      item: BED
    });

    expect(greenhouse.item).toEqual(GREENHOUSE);
    expect(bed.item).toEqual(BED);
  });

  it.each([BED, GREENHOUSE])('replaces a $kind with another one', (item) => {
    const other = { ...item, id: `${item.kind}-2` };

    const next = after(buildReadState({ item }), {
      type: INTERACTION_EVENTS.itemSelected,
      item: other
    });

    expect(next).toEqual(buildReadState({ item: other }));
  });

  it.each([
    [LAYOUT_MODES.read, buildReadState],
    [LAYOUT_MODES.position, buildPositionState]
  ])('clears the selected item in %s mode', (_mode, buildState) => {
    const next = after(buildState({ item: BED }), {
      type: INTERACTION_EVENTS.itemSelected,
      item: NOTHING
    });

    expect(next).toEqual(buildState());
  });

  it('keeps the sowing work when the active bed changes', () => {
    const sowing = buildBrushState({ plant: buildPlantListItem() });

    const next = after(sowing, {
      type: INTERACTION_EVENTS.itemSelected,
      item: BED
    });

    expect(next.activity).toBe(sowing.activity);
  });

  it.each([NOTHING, BED, GREENHOUSE])(
    'ignores the item that is already selected: $kind',
    (item) => {
      const state = buildReadState({ item });

      expect(
        reduceInteraction(state, {
          type: INTERACTION_EVENTS.itemSelected,
          item: { ...item }
        })
      ).toBe(state);
    }
  );
});

type EventType = LayoutInteractionEvent['type'];

const SAVE_EVENTS = [
  INTERACTION_EVENTS.savingStarted,
  INTERACTION_EVENTS.savePhaseChanged
] as const;

type SaveEventType = (typeof SAVE_EVENTS)[number];

const PLAN_EVENTS: {
  readonly [Type in Exclude<EventType, SaveEventType>]: Extract<
    LayoutInteractionEvent,
    { readonly type: Type }
  >;
} = {
  modeChanged: {
    type: INTERACTION_EVENTS.modeChanged,
    mode: LAYOUT_MODES.position
  },
  itemSelected: { type: INTERACTION_EVENTS.itemSelected, item: GREENHOUSE },
  selectToolChosen: { type: INTERACTION_EVENTS.selectToolChosen },
  brushSelected: {
    type: INTERACTION_EVENTS.brushSelected,
    pattern: BRUSH_PATTERNS.doubleRow
  },
  patternChosen: {
    type: INTERACTION_EVENTS.patternChosen,
    pattern: BRUSH_PATTERNS.doubleRow
  },
  plantChosen: {
    type: INTERACTION_EVENTS.plantChosen,
    plant: buildPlantListItem({ id: 'plant-9' })
  },
  plantReleased: { type: INTERACTION_EVENTS.plantReleased },
  cropsSelected: {
    type: INTERACTION_EVENTS.cropsSelected,
    ids: new Set(['crop-9'])
  },
  unplacedCropsMarked: {
    type: INTERACTION_EVENTS.unplacedCropsMarked,
    bedId: BED.id,
    cropIds: ['crop-9'],
    unplacedInBed: new Set(['crop-9'])
  },
  itemGestureStarted: {
    type: INTERACTION_EVENTS.itemGestureStarted,
    item: BED,
    gesture: buildItemDragGesture(BED.id)
  },
  itemGestureEnded: { type: INTERACTION_EVENTS.itemGestureEnded },
  sowingGestureStarted: {
    type: INTERACTION_EVENTS.sowingGestureStarted,
    gesture: buildMarqueeGesture()
  },
  sowingGestureMoved: {
    type: INTERACTION_EVENTS.sowingGestureMoved,
    kind: SOWING_GESTURES.marquee,
    current: { x: 9, y: 9 }
  },
  sowingGestureEnded: { type: INTERACTION_EVENTS.sowingGestureEnded },
  gestureCancelled: { type: INTERACTION_EVENTS.gestureCancelled },
  catalogDragStarted: {
    type: INTERACTION_EVENTS.catalogDragStarted,
    plant: buildPlantListItem({ id: 'plant-9' })
  },
  catalogDragEnded: { type: INTERACTION_EVENTS.catalogDragEnded },
  transplantStageChanged: {
    type: INTERACTION_EVENTS.transplantStageChanged,
    stage: TRANSPLANT_STAGES.choosing()
  },
  transplantClosed: {
    type: INTERACTION_EVENTS.transplantClosed,
    clearsSelection: true
  },
  elementsLost: {
    type: INTERACTION_EVENTS.elementsLost,
    bedIds: new Set([BED.id]),
    greenhouseIds: new Set(),
    cropIds: new Set(['crop-1'])
  }
};

const LOCKED_PHASES: readonly SavePhase[] = [
  SAVE_PHASES.saving,
  SAVE_PHASES.savedReloading,
  SAVE_PHASES.savedAwaitingReload
];

const FULL_CONTEXT = {
  item: BED,
  brushPattern: BRUSH_PATTERNS.doubleRow,
  plant: buildPlantListItem(),
  selectedCropIds: new Set(['crop-1'])
};

describe('reduceInteraction - saving', () => {
  it('has a row for every event that touches the plan', () => {
    const planEvents = Object.values(INTERACTION_EVENTS).filter(
      (type) => !SAVE_EVENTS.some((saveEvent) => saveEvent === type)
    );

    expect(new Set(Object.keys(PLAN_EVENTS))).toEqual(new Set(planEvents));
  });

  describe.each(LOCKED_PHASES)('in the phase %s', (saving) => {
    it.each(Object.entries(PLAN_EVENTS))('ignores %s', (_type, event) => {
      const states = [
        buildPositionState({ item: BED, saving }),
        buildSelectState({ ...FULL_CONTEXT, saving }),
        buildBrushState({ ...FULL_CONTEXT, saving })
      ];

      for (const state of states)
        expect(reduceInteraction(state, event)).toBe(state);
    });
  });

  it.each([
    ['position', buildPositionState({ item: BED })],
    ['the select tool', buildSelectState(FULL_CONTEXT)],
    ['the brush', buildBrushState(FULL_CONTEXT)]
  ])('keeps everything else of %s when it starts and ends', (_name, state) => {
    const saving = after(state, { type: INTERACTION_EVENTS.savingStarted });
    const reloading = after(saving, {
      type: INTERACTION_EVENTS.savePhaseChanged,
      phase: SAVE_PHASES.savedReloading
    });
    const idle = after(reloading, {
      type: INTERACTION_EVENTS.savePhaseChanged,
      phase: SAVE_PHASES.idle
    });

    expect(saving).toEqual({ ...state, saving: SAVE_PHASES.saving });
    expect(reloading).toEqual({ ...state, saving: SAVE_PHASES.savedReloading });
    expect(idle).toEqual(state);
  });

  it('keeps the same state when the phase does not change', () => {
    const state = buildBrushState();

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.savePhaseChanged,
        phase: SAVE_PHASES.idle
      })
    ).toBe(state);
  });

  it('accepts changes again after a failed reload', () => {
    const state = buildPositionState({
      saving: SAVE_PHASES.failedAwaitingReload
    });

    const next = after(state, {
      type: INTERACTION_EVENTS.itemSelected,
      item: BED
    });

    expect(next.item).toEqual(BED);
  });
});
