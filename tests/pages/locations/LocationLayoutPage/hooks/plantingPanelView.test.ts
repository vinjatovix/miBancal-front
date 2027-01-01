import { describe, expect, it } from 'vitest';

import type { LayoutInteractionState } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  PLANTING_PANEL_VIEWS,
  plantingPanelViewOf,
  type PlantingPanelView
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/plantingPanelView';
import {
  buildBrushState,
  buildCatalogDragState,
  buildMarqueeState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState,
  buildUnplacedStrokeState
} from '../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem();
const TWO_CROPS = new Set(['crop-1', 'crop-2']);

interface Situation {
  readonly name: string;
  readonly state?: LayoutInteractionState;
  readonly settledCropCount?: number;
  readonly hasHole?: boolean;
  readonly view: PlantingPanelView;
}

const SITUATIONS: readonly Situation[] = [
  {
    name: 'a transplant of loose crops',
    state: buildTransplantState(),
    view: PLANTING_PANEL_VIEWS.tabs
  },
  {
    name: 'a transplant of a hole',
    state: buildTransplantState(),
    hasHole: true,
    view: PLANTING_PANEL_VIEWS.details
  },
  {
    name: 'a plant dragged from the catalog',
    state: buildCatalogDragState(),
    view: PLANTING_PANEL_VIEWS.tabs
  },
  {
    name: 'a plant dragged from the catalog with crops selected',
    state: buildCatalogDragState({ selectedCropIds: TWO_CROPS }),
    settledCropCount: 2,
    view: PLANTING_PANEL_VIEWS.tabs
  },
  {
    name: 'the brush with a plant',
    state: buildBrushState({ plant }),
    view: PLANTING_PANEL_VIEWS.placing
  },
  {
    name: 'a stroke of a plant',
    state: buildStrokeState({ plant }),
    view: PLANTING_PANEL_VIEWS.placing
  },
  {
    name: 'one crop selected',
    state: buildSelectState({ selectedCropIds: new Set(['crop-1']) }),
    settledCropCount: 1,
    view: PLANTING_PANEL_VIEWS.details
  },
  {
    name: 'several crops selected',
    state: buildSelectState({ selectedCropIds: TWO_CROPS }),
    settledCropCount: 2,
    view: PLANTING_PANEL_VIEWS.details
  },
  {
    name: 'the brush with marked crops',
    state: buildBrushState({ selectedCropIds: TWO_CROPS }),
    view: PLANTING_PANEL_VIEWS.tabs
  },
  {
    name: 'a stroke of marked crops',
    state: buildUnplacedStrokeState(),
    view: PLANTING_PANEL_VIEWS.tabs
  },
  {
    name: 'the brush with a hole just placed',
    state: buildBrushState({ selectedCropIds: TWO_CROPS }),
    hasHole: true,
    view: PLANTING_PANEL_VIEWS.tabs
  },
  {
    name: 'the brush with nothing to place',
    state: buildBrushState(),
    view: PLANTING_PANEL_VIEWS.tabs
  },
  {
    name: 'the select tool with nothing selected',
    state: buildSelectState(),
    view: PLANTING_PANEL_VIEWS.tabs
  },
  {
    name: 'a selection box over a hole with nothing selected before',
    state: buildMarqueeState({ selectedCropIds: TWO_CROPS }),
    hasHole: true,
    view: PLANTING_PANEL_VIEWS.tabs
  },
  { name: 'no interaction', view: PLANTING_PANEL_VIEWS.tabs }
];

describe('plantingPanelViewOf', () => {
  it.each(SITUATIONS)(
    'shows $view with $name',
    ({ state, settledCropCount = 0, hasHole = false, view }) => {
      expect(plantingPanelViewOf({ state, settledCropCount, hasHole })).toBe(
        view
      );
    }
  );
});
