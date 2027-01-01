import { describe, expect, it } from 'vitest';

import { PLANTING_TOOLS } from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import { INTERACTION_EVENTS } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  restingBrush,
  restingWork
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/sowingWork';
import {
  buildBrushState,
  buildCatalogDragState,
  buildSelectState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem();
const dragged = buildPlantListItem({ id: 'plant-dragged' });
const selectedCropIds: ReadonlySet<string> = new Set(['crop-8', 'crop-9']);

const TOOLS = [
  [
    PLANTING_TOOLS.select,
    restingWork(PLANTING_TOOLS.select),
    buildSelectState({ selectedCropIds })
  ],
  [
    PLANTING_TOOLS.brush,
    restingBrush(plant),
    buildBrushState({ plant, selectedCropIds })
  ]
] as const;

describe('dragging a plant from the catalog', () => {
  it.each(TOOLS)(
    'goes and comes back with the %s tool',
    (_tool, resting, state) => {
      const dragging = reduceInteraction(state, {
        type: INTERACTION_EVENTS.catalogDragStarted,
        plant: dragged
      });

      expect(dragging).toEqual(
        buildCatalogDragState({ resting, dragged, selectedCropIds })
      );
      expect(
        reduceInteraction(dragging, {
          type: INTERACTION_EVENTS.catalogDragEnded
        })
      ).toEqual(state);
    }
  );

  it('cannot change the tool', () => {
    const state = buildCatalogDragState({ dragged });

    expect(
      reduceInteraction(state, { type: INTERACTION_EVENTS.selectToolChosen })
    ).toBe(state);
  });

  it('returns the same state when no drag is under way', () => {
    const state = buildBrushState({ plant });

    expect(
      reduceInteraction(state, { type: INTERACTION_EVENTS.catalogDragEnded })
    ).toBe(state);
  });
});
