import { describe, expect, it } from 'vitest';

import {
  areAssociationLinesTransparent,
  chosenPlantOf,
  draggedPlantOf,
  resolveItemDrag,
  sowingGestureOf,
  transplantStageOf
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { sowingToolOf } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import { ITEM_KINDS } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { PLANTING_TOOLS } from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import {
  buildBedRotationState,
  buildBrushState,
  buildCatalogDragState,
  buildGroupDragState,
  buildItemDragState,
  buildMarqueeState,
  buildPositionState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState
} from '../../../../../fixtures/layoutInteractionFixtures';
import {
  buildMarqueeGesture,
  buildStrokeGesture
} from '../../../../../fixtures/interactionGestureFixtures';
import {
  restingBrush,
  restingWork
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/sowingWork';
import { TRANSPLANT_STAGES } from '../../../../../fixtures/transplantStageFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem();

describe('identifying the task and the gesture', () => {
  it('finds the gesture of each tool', () => {
    expect(sowingGestureOf(buildMarqueeState())).toEqual(buildMarqueeGesture());
    expect(sowingGestureOf(buildStrokeState())).toEqual(buildStrokeGesture());
    expect(sowingGestureOf(buildSelectState())).toBeNull();
    expect(sowingGestureOf(buildCatalogDragState())).toBeNull();
    expect(sowingGestureOf(buildItemDragState())).toBeNull();
  });

  it('finds the dragged plant and keeps the chosen one', () => {
    const dragged = buildPlantListItem({ id: 'plant-dragged' });
    const state = buildCatalogDragState({
      dragged,
      resting: restingBrush(plant)
    });

    expect(draggedPlantOf(state)).toBe(dragged);
    expect(chosenPlantOf(state)).toBe(plant);
    expect(draggedPlantOf(buildBrushState({ plant }))).toBeNull();
  });

  it('finds the transplant stage, which never has a chosen plant', () => {
    const stage = TRANSPLANT_STAGES.placing();

    expect(transplantStageOf(buildTransplantState({ stage }))).toBe(stage);
    expect(chosenPlantOf(buildTransplantState())).toBeNull();
    expect(transplantStageOf(buildSelectState())).toBeNull();
  });

  it('tells which kind of item is dragged', () => {
    const bed = { kind: ITEM_KINDS.bed, id: 'bed-1' } as const;
    const greenhouse = {
      kind: ITEM_KINDS.greenhouse,
      id: 'greenhouse-1'
    } as const;

    expect(resolveItemDrag(buildItemDragState(bed))).toBe(ITEM_KINDS.bed);
    expect(resolveItemDrag(buildItemDragState(greenhouse))).toBe(
      ITEM_KINDS.greenhouse
    );
    expect(resolveItemDrag(buildPositionState({ item: bed }))).toBe(
      ITEM_KINDS.none
    );
    expect(resolveItemDrag(buildBedRotationState(bed))).toBe(ITEM_KINDS.none);
    expect(resolveItemDrag(undefined)).toBeUndefined();
  });

  it('keeps the tool to return to during each task', () => {
    const tool = PLANTING_TOOLS.select;

    expect(
      sowingToolOf(buildCatalogDragState({ resting: restingWork(tool) }))
    ).toBe(tool);
    expect(sowingToolOf(buildTransplantState())).toBe(tool);
  });
});

describe('association lines during gestures and tasks', () => {
  it.each([
    ['a stroke', buildStrokeState()],
    [
      'placing a transplant',
      buildTransplantState({ stage: TRANSPLANT_STAGES.placing() })
    ],
    [
      'submitting a transplant',
      buildTransplantState({ stage: TRANSPLANT_STAGES.submitting() })
    ]
  ])('lets the pointer through during %s', (_situation, state) => {
    expect(areAssociationLinesTransparent(state)).toBe(true);
  });

  it.each([
    ['dragging a bed', buildItemDragState()],
    ['rotating a bed', buildBedRotationState()],
    ['drawing a marquee', buildMarqueeState()],
    ['dragging a group', buildGroupDragState()],
    ['dragging a plant from the catalog', buildCatalogDragState()],
    ['choosing a transplant destination', buildTransplantState()],
    [
      'showing the transplant result',
      buildTransplantState({ stage: TRANSPLANT_STAGES.done() })
    ],
    ['a component without a state', undefined]
  ])('keeps the lines reachable with %s', (_situation, state) => {
    expect(areAssociationLinesTransparent(state)).toBe(false);
  });
});
