import { describe, expect, it } from 'vitest';

import {
  LAYOUT_MODES,
  type LayoutMode,
  type ResolvedBed
} from '../../../../../src/components/beds/layout/utils/layoutTypes';
import type { LayoutInteractionState } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  restingBrush,
  restingWork
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/sowingWork';
import {
  offersSowingDay,
  sowingSurfacesFor
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/sowingSurfaces';
import { SEEDBED_TYPE, type BedType } from '../../../../../src/types/Bed/Bed';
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

function bedOfType(bedType: BedType | undefined): ResolvedBed {
  return {
    id: 'bed-a',
    name: 'Bancal A',
    width: 100,
    height: 100,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0,
    ...(bedType && { bedType })
  };
}

function sowingDaySurface(
  state: LayoutInteractionState,
  mode: LayoutMode = LAYOUT_MODES.plants,
  bedType?: BedType
): boolean {
  const bed = bedOfType(bedType);
  return sowingSurfacesFor({
    editor: { mode, placedBeds: [bed] },
    placement: {
      toolMode: PLANTING_TOOLS.brush,
      activePlant: plant,
      holeSelection: null,
      selectedCrops: [],
      interaction: { state }
    },
    selectedBed: bed
  }).sowingDay;
}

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

describe('sowingSurfacesFor sowing day', () => {
  it.each<BedType | undefined>([
    undefined,
    'in_ground',
    'raised_bed',
    'container',
    SEEDBED_TYPE
  ])('shows the day on a bed of type %s', (bedType) => {
    const state = buildBrushState({ plant });

    expect(sowingDaySurface(state, LAYOUT_MODES.plants, bedType)).toBe(true);
  });

  it.each([LAYOUT_MODES.read, LAYOUT_MODES.position])(
    'hides the day in the %s mode',
    (mode) => {
      expect(sowingDaySurface(buildBrushState({ plant }), mode)).toBe(false);
    }
  );
});
