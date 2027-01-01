import { describe, expect, it } from 'vitest';

import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import {
  selectedCropIdsOf,
  sowingGestureOf
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import {
  reduceInteraction,
  sowingToolOf
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import {
  INTERACTION_EVENTS,
  type SowingEvent
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  buildBrushState,
  buildCropsSelected,
  buildPositionState,
  buildReadState,
  buildSelectState,
  buildUnplacedStrokeState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem({ id: 'plant-1' });
const otherPlant = buildPlantListItem({ id: 'plant-2' });
const selectedCropIds: ReadonlySet<string> = new Set(['crop-1']);

const SOWING_EVENTS: readonly SowingEvent[] = [
  { type: INTERACTION_EVENTS.selectToolChosen },
  { type: INTERACTION_EVENTS.brushSelected, pattern: BRUSH_PATTERNS.doubleRow },
  { type: INTERACTION_EVENTS.patternChosen, pattern: BRUSH_PATTERNS.doubleRow },
  { type: INTERACTION_EVENTS.plantChosen, plant },
  { type: INTERACTION_EVENTS.plantReleased },
  buildCropsSelected(selectedCropIds)
];

describe('sowing tools', () => {
  it('releases the plant and keeps the selection when choosing the select tool', () => {
    const next = reduceInteraction(
      buildBrushState({ plant, selectedCropIds }),
      { type: INTERACTION_EVENTS.selectToolChosen }
    );

    expect(next).toEqual(buildSelectState({ selectedCropIds }));
  });

  it('keeps the pattern and the selection when choosing the brush', () => {
    const context = {
      brushPattern: BRUSH_PATTERNS.doubleRow,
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
  const brushPattern = BRUSH_PATTERNS.doubleRow;

  it.each([
    [
      PLANTING_TOOLS.select,
      buildSelectState({ brushPattern, selectedCropIds })
    ],
    [
      PLANTING_TOOLS.brush,
      buildBrushState({ brushPattern, plant: otherPlant, selectedCropIds })
    ]
  ])(
    'takes the brush with the last pattern when a plant is chosen with the %s tool',
    (_tool, state) => {
      const next = reduceInteraction(state, {
        type: INTERACTION_EVENTS.plantChosen,
        plant
      });

      expect(next).toEqual(buildBrushState({ brushPattern, plant }));
    }
  );

  it('goes back to the select tool when the chosen plant is chosen again', () => {
    const next = reduceInteraction(
      buildBrushState({ plant, selectedCropIds }),
      { type: INTERACTION_EVENTS.plantChosen, plant: { ...plant } }
    );

    expect(next).toEqual(buildSelectState());
  });

  it('goes back to the select tool with the selection when the plant is released', () => {
    const next = reduceInteraction(
      buildBrushState({ plant, selectedCropIds }),
      { type: INTERACTION_EVENTS.plantReleased }
    );

    expect(next).toEqual(buildSelectState({ selectedCropIds }));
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

    const next = reduceInteraction(
      buildState({ selectedCropIds }),
      buildCropsSelected(ids)
    );

    expect(next).toEqual(buildState({ selectedCropIds: ids }));
  });

  it('leaves only the crop of the other bed when one joins the selection', () => {
    const next = reduceInteraction(
      buildSelectState({ selectedCropIds: new Set(['a1']) }),
      buildCropsSelected(
        new Set(['a1', 'b1']),
        new Map([
          ['a1', 'bed-a'],
          ['b1', 'bed-b']
        ])
      )
    );

    expect(selectedCropIdsOf(next)).toEqual(new Set(['b1']));
  });

  it.each([
    [PLANTING_TOOLS.select, buildSelectState()],
    [PLANTING_TOOLS.brush, buildBrushState()]
  ])(
    'ignores an empty selection with the %s tool when nothing is selected',
    (_tool, state) => {
      expect(reduceInteraction(state, buildCropsSelected(new Set()))).toBe(
        state
      );
    }
  );

  it('goes back to the select tool when the brush loses its last mark', () => {
    const next = reduceInteraction(
      buildBrushState({ selectedCropIds }),
      buildCropsSelected(new Set())
    );

    expect(next).toEqual(buildSelectState());
  });

  it('keeps the brush with its plant when the selection is cleared', () => {
    const next = reduceInteraction(
      buildBrushState({ plant, selectedCropIds }),
      buildCropsSelected(new Set())
    );

    expect(next).toEqual(buildBrushState({ plant }));
  });

  it('keeps the brush while some marks remain', () => {
    const next = reduceInteraction(
      buildBrushState({ selectedCropIds: new Set(['crop-1', 'crop-2']) }),
      buildCropsSelected(selectedCropIds)
    );

    expect(next).toEqual(buildBrushState({ selectedCropIds }));
  });

  it('keeps the stroke when the selection is cleared in the middle of it', () => {
    const state = buildUnplacedStrokeState();

    const next = reduceInteraction(state, buildCropsSelected(new Set()));

    expect(sowingToolOf(next)).toBe(PLANTING_TOOLS.brush);
    expect(sowingGestureOf(next)).toBe(sowingGestureOf(state));
  });

  it('takes the new selection when the same crops are selected again', () => {
    const ids = new Set(selectedCropIds);

    const next = reduceInteraction(
      buildSelectState({ selectedCropIds }),
      buildCropsSelected(ids)
    );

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
