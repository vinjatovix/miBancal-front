import { describe, expect, it } from 'vitest';

import type { LayoutInteractionState } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  restingBrush,
  restingWork
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/sowingWork';
import { offersSowingDay } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/sowingSurfaces';
import { PLANTING_TOOLS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import {
  buildBrushState,
  buildCatalogDragState,
  buildPositionState,
  buildReadState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState,
  buildUnplacedStrokeState
} from '../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import { TRANSPLANT_STAGES } from '../../../../fixtures/transplantStageFixtures';

const plant = buildPlantListItem();

const SHOWN: readonly [string, LayoutInteractionState][] = [
  ['the brush with a plant', buildBrushState({ plant })],
  ['a brush stroke in progress', buildStrokeState({ plant })],
  [
    'a catalog drag over the brush with a plant',
    buildCatalogDragState({ resting: restingBrush(plant) })
  ]
];

const HIDDEN: readonly [string, LayoutInteractionState][] = [
  ['the select tool', buildSelectState()],
  ['the brush without a plant', buildBrushState()],
  [
    'unplaced crops marked for the brush',
    buildBrushState({ selectedCropIds: new Set(['crop-1']) })
  ],
  ['a stroke of unplaced crops', buildUnplacedStrokeState()],
  [
    'a catalog drag over the select tool',
    buildCatalogDragState({ resting: restingWork(PLANTING_TOOLS.select) })
  ],
  [
    'a catalog drag over the brush without a plant',
    buildCatalogDragState({ resting: restingBrush(null) })
  ],
  [
    'a transplant being placed',
    buildTransplantState({ stage: TRANSPLANT_STAGES.placing() })
  ],
  ['the read mode', buildReadState()],
  ['the position mode', buildPositionState()]
];

describe('offersSowingDay', () => {
  it.each(SHOWN)('offers the day with %s', (_label, state) => {
    expect(offersSowingDay(state)).toBe(true);
  });

  it.each(HIDDEN)('hides the day with %s', (_label, state) => {
    expect(offersSowingDay(state)).toBe(false);
  });

  it('hides the day without an interaction state', () => {
    expect(offersSowingDay(undefined)).toBe(false);
  });
});
