import { describe, expect, it } from 'vitest';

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
  buildBrushState,
  buildPositionState,
  buildReadState,
  buildSelectState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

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

  it('returns to sowing with the single sowing after using it', () => {
    const state = after(
      buildBrushState(),
      { type: INTERACTION_EVENTS.plantSingleChosen },
      { type: INTERACTION_EVENTS.modeChanged, mode: LAYOUT_MODES.read },
      { type: INTERACTION_EVENTS.modeChanged, mode: LAYOUT_MODES.plants }
    );

    expect(state.activity).toMatchObject({
      work: { kind: PLANTING_TOOLS.plantSingle }
    });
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
