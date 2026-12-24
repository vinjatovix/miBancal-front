import { describe, expect, it } from 'vitest';

import { PLANTING_TOOLS } from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import { INTERACTION_EVENTS } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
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
  [PLANTING_TOOLS.select, buildSelectState],
  [PLANTING_TOOLS.brush, buildBrushState]
] as const;

describe('dragging a plant from the catalog', () => {
  it.each(TOOLS)('goes and comes back with the %s tool', (tool, buildState) => {
    const state = buildState({ plant, selectedCropIds });
    const dragging = reduceInteraction(state, {
      type: INTERACTION_EVENTS.catalogDragStarted,
      plant: dragged
    });

    expect(dragging).toEqual(
      buildCatalogDragState({ tool, plant, dragged, selectedCropIds })
    );
    expect(
      reduceInteraction(dragging, { type: INTERACTION_EVENTS.catalogDragEnded })
    ).toEqual(state);
  });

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
