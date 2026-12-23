import { describe, expect, it } from 'vitest';

import {
  INTERACTION_EVENTS,
  ITEM_KINDS
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { areAssociationLinesTransparent } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import {
  buildBrushState,
  buildPositionState,
  buildReadState,
  buildSelectState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const BED = { kind: ITEM_KINDS.bed, id: 'bed-1' } as const;
const GREENHOUSE = { kind: ITEM_KINDS.greenhouse, id: 'greenhouse-1' } as const;
const plant = buildPlantListItem();
const selectedCropIds: ReadonlySet<string> = new Set(['crop-1']);

const IDLE = { isPlacingUnplaced: false, isPlacingTransplant: false };

const STATES_WITH_REACHABLE_LINES = [
  ['reading', buildReadState()],
  ['reading with a greenhouse selected', buildReadState({ item: GREENHOUSE })],
  ['reading with a bed selected', buildReadState({ item: BED })],
  ['positioning', buildPositionState()],
  ['positioning with a bed selected', buildPositionState({ item: BED })],
  [
    'positioning with a greenhouse selected',
    buildPositionState({ item: GREENHOUSE })
  ],
  ['selecting crops', buildSelectState()],
  ['selecting crops with a plant chosen', buildSelectState({ plant })],
  ['selecting with crops selected', buildSelectState({ selectedCropIds })],
  ['brushing without a plant', buildBrushState()],
  [
    'brushing with crops selected and no plant',
    buildBrushState({ selectedCropIds })
  ]
] as const;

const STATES_WITH_TRANSPARENT_LINES = [
  ['brushing with a plant', buildBrushState({ plant })],
  [
    'brushing with a plant and crops selected',
    buildBrushState({ plant, selectedCropIds })
  ]
] as const;

describe('areAssociationLinesTransparent', () => {
  it.each(STATES_WITH_REACHABLE_LINES)(
    'keeps the lines reachable while %s',
    (_situation, state) => {
      expect(areAssociationLinesTransparent(state, IDLE)).toBe(false);
    }
  );

  it.each(STATES_WITH_TRANSPARENT_LINES)(
    'lets the pointer through while %s',
    (_situation, state) => {
      expect(areAssociationLinesTransparent(state, IDLE)).toBe(true);
    }
  );

  it('lets the pointer through with the single sowing and a plant', () => {
    const single = reduceInteraction(buildBrushState({ plant }), {
      type: INTERACTION_EVENTS.plantSingleChosen
    });

    expect(areAssociationLinesTransparent(single, IDLE)).toBe(true);
  });

  it.each([
    { task: 'an unplaced crop', placing: { ...IDLE, isPlacingUnplaced: true } },
    { task: 'a transplant', placing: { ...IDLE, isPlacingTransplant: true } }
  ])('lets the pointer through while placing $task', ({ placing }) => {
    expect(areAssociationLinesTransparent(buildSelectState(), placing)).toBe(
      true
    );
  });

  it('uses only the placing flags without a state', () => {
    expect(areAssociationLinesTransparent(undefined, IDLE)).toBe(false);
    expect(
      areAssociationLinesTransparent(undefined, {
        ...IDLE,
        isPlacingUnplaced: true
      })
    ).toBe(true);
  });
});
