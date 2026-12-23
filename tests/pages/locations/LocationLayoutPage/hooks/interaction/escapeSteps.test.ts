import { describe, expect, it } from 'vitest';

import { ITEM_KINDS } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  chosenPlantOf,
  ESCAPE_STEPS,
  escapeStep,
  itemGestureOf,
  selectedCropIdsOf,
  sowingGestureOf,
  type EscapeStep
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionEvent,
  type LayoutInteractionState
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { TRANSPLANT_PHASES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import {
  buildBedRotationState,
  buildBrushState,
  buildCatalogDragState,
  buildCropDragState,
  buildGroupDragState,
  buildItemDragState,
  buildMarqueeState,
  buildPlaceOneState,
  buildPositionState,
  buildReadState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildMarqueeGesture } from '../../../../../fixtures/interactionGestureFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';
import {
  buildTransplantSession,
  TRANSPLANT_STAGES
} from '../../../../../fixtures/transplantStageFixtures';

const plant = buildPlantListItem();
const selectedCropIds: ReadonlySet<string> = new Set(['crop-1']);
const bed = { kind: ITEM_KINDS.bed, id: 'bed-1' } as const;
const greenhouse = { kind: ITEM_KINDS.greenhouse, id: 'house-1' } as const;
const track = { from: { x: 0, y: 0 }, to: { x: 10, y: 0 }, cropId: null };

const placing = TRANSPLANT_STAGES.placing();
const drawingTransplant = buildTransplantState({
  stage: {
    phase: TRANSPLANT_PHASES.placing,
    session: buildTransplantSession(),
    track
  }
});

type Row = readonly [string, LayoutInteractionState, EscapeStep];

const FULL = { plant, selectedCropIds };

const ROWS: readonly Row[] = [
  ['an item drag', buildItemDragState(), ESCAPE_STEPS.cancelGesture],
  ['a bed rotation', buildBedRotationState(), ESCAPE_STEPS.cancelGesture],
  ['a marquee', buildMarqueeState(FULL), ESCAPE_STEPS.cancelGesture],
  ['a group drag', buildGroupDragState(FULL), ESCAPE_STEPS.cancelGesture],
  ['a stroke', buildStrokeState(FULL), ESCAPE_STEPS.cancelGesture],
  ['a crop drag', buildCropDragState(FULL), ESCAPE_STEPS.cancelGesture],
  ['a transplant gesture', drawingTransplant, ESCAPE_STEPS.cancelGesture],
  [
    'a transplant being sent',
    buildTransplantState({ stage: TRANSPLANT_STAGES.submitting() }),
    ESCAPE_STEPS.none
  ],
  [
    'a transplant being placed',
    buildTransplantState({ stage: placing }),
    ESCAPE_STEPS.cancelTransplant
  ],
  [
    'a crop being placed',
    buildPlaceOneState({ selectedCropIds }),
    ESCAPE_STEPS.endPlacement
  ],
  [
    'selected crops and a plant with the select tool',
    buildSelectState(FULL),
    ESCAPE_STEPS.clearSelection
  ],
  [
    'a plant with the select tool',
    buildSelectState({ plant }),
    ESCAPE_STEPS.releasePlant
  ],
  [
    'selected crops and a plant with the brush',
    buildBrushState(FULL),
    ESCAPE_STEPS.releasePlant
  ],
  [
    'selected crops with the brush',
    buildBrushState({ selectedCropIds }),
    ESCAPE_STEPS.clearSelection
  ],
  [
    'a selected bed',
    buildPositionState({ item: bed }),
    ESCAPE_STEPS.deselectItem
  ],
  [
    'a selected greenhouse',
    buildPositionState({ item: greenhouse }),
    ESCAPE_STEPS.deselectItem
  ],
  ['a bed being read', buildReadState({ item: bed }), ESCAPE_STEPS.none],
  ['nothing to position', buildPositionState(), ESCAPE_STEPS.none],
  ['nothing to select', buildSelectState(), ESCAPE_STEPS.none],
  ['nothing to sow', buildBrushState(), ESCAPE_STEPS.none],
  ['a catalog drag', buildCatalogDragState({ plant }), ESCAPE_STEPS.none],
  ['a transplant dialog', buildTransplantState(), ESCAPE_STEPS.none]
];

const STEP_EVENTS: readonly (readonly [EscapeStep, LayoutInteractionEvent])[] =
  [
    [ESCAPE_STEPS.cancelGesture, { type: INTERACTION_EVENTS.gestureCancelled }],
    [ESCAPE_STEPS.releasePlant, { type: INTERACTION_EVENTS.plantReleased }],
    [
      ESCAPE_STEPS.clearSelection,
      { type: INTERACTION_EVENTS.cropsSelected, ids: new Set() }
    ]
  ];

function factsOf(state: LayoutInteractionState) {
  return {
    gesture: itemGestureOf(state) ?? sowingGestureOf(state),
    plant: chosenPlantOf(state),
    selection: [...selectedCropIdsOf(state)]
  };
}

function changedFacts(state: LayoutInteractionState): readonly string[] {
  const step = escapeStep(state, { isSaving: false });
  const event = STEP_EVENTS.find(([name]) => name === step)?.[1];
  const before = factsOf(state);
  const after = factsOf(event ? reduceInteraction(state, event) : state);
  return (['gesture', 'plant', 'selection'] as const).filter(
    (fact) => JSON.stringify(before[fact]) !== JSON.stringify(after[fact])
  );
}

describe('escapeStep', () => {
  it.each(ROWS)('finds the step for %s', (_name, state, step) => {
    expect(escapeStep(state, { isSaving: false })).toBe(step);
  });

  it.each<readonly [string, LayoutInteractionState, string]>([
    ['the gesture of a stroke', buildStrokeState(FULL), 'gesture'],
    [
      'the gesture of a marquee',
      buildMarqueeState({
        ...FULL,
        gesture: buildMarqueeGesture({ previousSelection: selectedCropIds })
      }),
      'gesture'
    ],
    ['the plant with the brush', buildBrushState(FULL), 'plant'],
    ['the selection with the select tool', buildSelectState(FULL), 'selection'],
    [
      'the selection with the brush',
      buildBrushState({ selectedCropIds }),
      'selection'
    ]
  ])('changes only %s', (_name, state, fact) => {
    expect(changedFacts(state)).toEqual([fact]);
  });

  it.each([
    ['the select tool', buildSelectState(FULL)],
    ['the brush', buildBrushState({ selectedCropIds })]
  ])('keeps the selection of %s while saving', (_tool, state) => {
    expect(escapeStep(state, { isSaving: true })).toBe(ESCAPE_STEPS.none);
  });

  it('still releases the plant of the brush while saving', () => {
    expect(escapeStep(buildBrushState(FULL), { isSaving: true })).toBe(
      ESCAPE_STEPS.releasePlant
    );
  });
});
