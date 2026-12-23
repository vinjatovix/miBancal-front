import { describe, expect, it } from 'vitest';

import { LAYOUT_MODES } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import { INTERACTION_EVENTS } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  buildBrushState,
  buildCatalogDragState,
  buildPlaceOneState,
  buildPositionState,
  buildReadState,
  buildSelectState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem();
const dragged = buildPlantListItem({ id: 'plant-dragged' });
const selectedCropIds: ReadonlySet<string> = new Set(['crop-8', 'crop-9']);
const NO_IDS: ReadonlySet<string> = new Set();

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

  it('ends the placement of a crop', () => {
    expect(
      reduceInteraction(buildPlaceOneState({ selectedCropIds }), {
        type: INTERACTION_EVENTS.catalogDragStarted,
        plant: dragged
      })
    ).toEqual(buildCatalogDragState({ dragged, selectedCropIds }));
  });

  it('cannot change the tool', () => {
    const state = buildCatalogDragState({ dragged });

    expect(
      reduceInteraction(state, { type: INTERACTION_EVENTS.selectToolChosen })
    ).toBe(state);
  });

  it('returns the same state when no drag is under way', () => {
    const state = buildPlaceOneState();

    expect(
      reduceInteraction(state, { type: INTERACTION_EVENTS.catalogDragEnded })
    ).toBe(state);
  });
});

describe('placing an unplaced crop', () => {
  it.each(TOOLS)(
    'releases the plant and keeps the selection with the %s tool',
    (tool, buildState) => {
      for (const ids of [NO_IDS, selectedCropIds]) {
        const placing = reduceInteraction(
          buildState({ plant, selectedCropIds: ids }),
          {
            type: INTERACTION_EVENTS.placeOneStarted,
            bedId: 'bed-1',
            cropId: 'crop-1'
          }
        );

        expect(placing).toEqual(
          buildPlaceOneState({ tool, selectedCropIds: ids })
        );
        expect(
          reduceInteraction(placing, {
            type: INTERACTION_EVENTS.placementEnded
          })
        ).toEqual(buildState({ selectedCropIds: ids }));
      }
    }
  );

  it('changes to another crop', () => {
    expect(
      reduceInteraction(buildPlaceOneState(), {
        type: INTERACTION_EVENTS.placeOneStarted,
        bedId: 'bed-2',
        cropId: 'crop-2'
      })
    ).toEqual(buildPlaceOneState({ bedId: 'bed-2', cropId: 'crop-2' }));
  });

  it.each(TOOLS)(
    'ends with the chosen plant and the %s tool',
    (tool, buildState) => {
      expect(
        reduceInteraction(buildPlaceOneState({ tool, selectedCropIds }), {
          type: INTERACTION_EVENTS.plantChosen,
          plant
        })
      ).toEqual(buildState({ plant }));
    }
  );

  it('ends when the mode changes', () => {
    const state = buildPlaceOneState({ tool: PLANTING_TOOLS.select });
    const changeTo = (
      mode: typeof LAYOUT_MODES.read | typeof LAYOUT_MODES.position
    ) =>
      reduceInteraction(state, { type: INTERACTION_EVENTS.modeChanged, mode });

    expect(changeTo(LAYOUT_MODES.read)).toEqual(
      buildReadState({ sowingTool: PLANTING_TOOLS.select })
    );
    expect(changeTo(LAYOUT_MODES.position)).toEqual(
      buildPositionState({ sowingTool: PLANTING_TOOLS.select })
    );
  });

  it.each([
    INTERACTION_EVENTS.selectToolChosen,
    INTERACTION_EVENTS.brushSelected,
    INTERACTION_EVENTS.plantReleased,
    INTERACTION_EVENTS.catalogDragEnded
  ])('ignores %s', (type) => {
    const state = buildPlaceOneState();

    expect(reduceInteraction(state, { type })).toBe(state);
  });

  it('ignores the pattern of a brush selection', () => {
    const state = buildPlaceOneState();

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.brushSelected,
        pattern: BRUSH_PATTERNS.doubleRow
      })
    ).toBe(state);
  });

  it.each([
    ['its crop', [], ['crop-1']],
    ['its bed', ['bed-1'], []]
  ])('ends when %s is lost', (_element, bedIds, cropIds) => {
    expect(
      reduceInteraction(buildPlaceOneState({ selectedCropIds }), {
        type: INTERACTION_EVENTS.elementsLost,
        bedIds: new Set(bedIds),
        greenhouseIds: NO_IDS,
        cropIds: new Set(cropIds)
      })
    ).toEqual(buildBrushState({ selectedCropIds }));
  });

  it('goes on when other elements are lost', () => {
    const state = buildPlaceOneState({ selectedCropIds });

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.elementsLost,
        bedIds: new Set(['bed-9']),
        greenhouseIds: NO_IDS,
        cropIds: new Set(['crop-7'])
      })
    ).toBe(state);
  });
});
