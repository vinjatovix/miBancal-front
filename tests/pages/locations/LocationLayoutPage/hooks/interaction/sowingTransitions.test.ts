import { describe, expect, it } from 'vitest';

import { LAYOUT_MODES } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import { selectedCropIdsOf } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import {
  INTERACTION_EVENTS,
  type SowingEvent
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  buildBrushState,
  buildPositionState,
  buildReadState,
  buildSelectState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem({ id: 'plant-1' });
const otherPlant = buildPlantListItem({ id: 'plant-2' });
const selectedCropIds: ReadonlySet<string> = new Set(['crop-1']);

const SOWING_EVENTS: readonly SowingEvent[] = [
  { type: INTERACTION_EVENTS.selectToolChosen },
  { type: INTERACTION_EVENTS.brushSelected, pattern: BRUSH_PATTERNS.doubleRow },
  { type: INTERACTION_EVENTS.plantSingleChosen },
  { type: INTERACTION_EVENTS.patternChosen, pattern: BRUSH_PATTERNS.doubleRow },
  { type: INTERACTION_EVENTS.plantChosen, plant },
  { type: INTERACTION_EVENTS.plantReleased },
  { type: INTERACTION_EVENTS.cropsSelected, ids: selectedCropIds }
];

describe('sowing tools', () => {
  it('keeps the plant and the selection when choosing the select tool', () => {
    const next = reduceInteraction(
      buildBrushState({ plant, selectedCropIds }),
      { type: INTERACTION_EVENTS.selectToolChosen }
    );

    expect(next).toEqual(buildSelectState({ plant, selectedCropIds }));
  });

  it('keeps the pattern, the plant and the selection when choosing the brush', () => {
    const context = {
      brushPattern: BRUSH_PATTERNS.doubleRow,
      plant,
      selectedCropIds
    } as const;

    const next = reduceInteraction(buildSelectState(context), {
      type: INTERACTION_EVENTS.brushSelected
    });

    expect(next).toEqual(buildBrushState(context));
  });

  it('changes the pattern when choosing the brush with one', () => {
    const next = reduceInteraction(buildSelectState(), {
      type: INTERACTION_EVENTS.brushSelected,
      pattern: BRUSH_PATTERNS.staggeredTriangle
    });

    expect(next).toEqual(
      buildBrushState({ brushPattern: BRUSH_PATTERNS.staggeredTriangle })
    );
  });

  it('keeps the plant and the selection when choosing the single sowing', () => {
    const next = reduceInteraction(
      buildBrushState({ plant, selectedCropIds }),
      { type: INTERACTION_EVENTS.plantSingleChosen }
    );

    expect(next.activity).toEqual({
      mode: LAYOUT_MODES.plants,
      selectedCropIds,
      work: { kind: PLANTING_TOOLS.plantSingle, plant }
    });
  });

  it.each([
    [PLANTING_TOOLS.select, buildSelectState],
    [PLANTING_TOOLS.brush, buildBrushState]
  ])('changes the pattern with the %s tool', (_tool, buildState) => {
    const next = reduceInteraction(buildState(), {
      type: INTERACTION_EVENTS.patternChosen,
      pattern: BRUSH_PATTERNS.singleRow
    });

    expect(next).toEqual(
      buildState({ brushPattern: BRUSH_PATTERNS.singleRow })
    );
  });

  it('ignores the tool and the pattern that are already active', () => {
    const select = buildSelectState();
    const brush = buildBrushState();

    expect(
      reduceInteraction(select, { type: INTERACTION_EVENTS.selectToolChosen })
    ).toBe(select);
    expect(
      reduceInteraction(brush, { type: INTERACTION_EVENTS.brushSelected })
    ).toBe(brush);
    expect(
      reduceInteraction(brush, {
        type: INTERACTION_EVENTS.patternChosen,
        pattern: BRUSH_PATTERNS.individual
      })
    ).toBe(brush);
  });
});

describe('sowing plant', () => {
  it.each([
    [PLANTING_TOOLS.select, buildSelectState],
    [PLANTING_TOOLS.brush, buildBrushState]
  ])(
    'chooses the plant, clears the selection and keeps the %s tool',
    (_tool, buildState) => {
      const next = reduceInteraction(
        buildState({ plant: otherPlant, selectedCropIds }),
        { type: INTERACTION_EVENTS.plantChosen, plant }
      );

      expect(next).toEqual(buildState({ plant }));
    }
  );

  it('releases the chosen plant and clears the selection when chosen again', () => {
    const next = reduceInteraction(
      buildBrushState({ plant, selectedCropIds }),
      { type: INTERACTION_EVENTS.plantChosen, plant: { ...plant } }
    );

    expect(next).toEqual(buildBrushState());
  });

  it('releases the plant and keeps the selection', () => {
    const next = reduceInteraction(
      buildBrushState({ plant, selectedCropIds }),
      { type: INTERACTION_EVENTS.plantReleased }
    );

    expect(next).toEqual(buildBrushState({ selectedCropIds }));
  });

  it('ignores the release without a plant', () => {
    const state = buildBrushState({ selectedCropIds });

    expect(
      reduceInteraction(state, { type: INTERACTION_EVENTS.plantReleased })
    ).toBe(state);
  });
});

describe('sowing selection', () => {
  it.each([
    [PLANTING_TOOLS.select, buildSelectState],
    [PLANTING_TOOLS.brush, buildBrushState]
  ])('changes the selection with the %s tool', (_tool, buildState) => {
    const ids = new Set(['crop-2', 'crop-3']);

    const next = reduceInteraction(buildState({ plant, selectedCropIds }), {
      type: INTERACTION_EVENTS.cropsSelected,
      ids
    });

    expect(next).toEqual(buildState({ plant, selectedCropIds: ids }));
  });

  it('ignores an empty selection when nothing is selected', () => {
    const state = buildSelectState();

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.cropsSelected,
        ids: new Set()
      })
    ).toBe(state);
  });

  it('takes the new selection when the same crops are selected again', () => {
    const ids = new Set(selectedCropIds);

    const next = reduceInteraction(buildSelectState({ selectedCropIds }), {
      type: INTERACTION_EVENTS.cropsSelected,
      ids
    });

    expect(selectedCropIdsOf(next)).toBe(ids);
  });
});

describe('sowing events outside sowing', () => {
  it.each(SOWING_EVENTS)('ignores $type', (event) => {
    const read = buildReadState();
    const position = buildPositionState();

    expect(reduceInteraction(read, event)).toBe(read);
    expect(reduceInteraction(position, event)).toBe(position);
  });
});
