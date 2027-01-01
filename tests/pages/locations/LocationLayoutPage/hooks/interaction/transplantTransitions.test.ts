import { describe, expect, it } from 'vitest';

import { LAYOUT_MODES } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionEvent
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { TRANSPLANT_PHASES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import {
  buildBrushState,
  buildCatalogDragState,
  buildSelectState,
  buildTransplantState
} from '../../../../../fixtures/layoutInteractionFixtures';
import {
  buildTransplantSession,
  TRANSPLANT_STAGES
} from '../../../../../fixtures/transplantStageFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem();
const selectedCropIds: ReadonlySet<string> = new Set(['crop-1']);
const NO_IDS: ReadonlySet<string> = new Set();

const STAGES = [
  TRANSPLANT_STAGES.choosing(),
  TRANSPLANT_STAGES.placing(),
  TRANSPLANT_STAGES.resolvingPending(),
  TRANSPLANT_STAGES.submitting(),
  TRANSPLANT_STAGES.done()
];

const IGNORED_EVENTS: readonly LayoutInteractionEvent[] = [
  { type: INTERACTION_EVENTS.modeChanged, mode: LAYOUT_MODES.read },
  { type: INTERACTION_EVENTS.selectToolChosen },
  { type: INTERACTION_EVENTS.brushSelected },
  { type: INTERACTION_EVENTS.plantChosen, plant },
  { type: INTERACTION_EVENTS.plantReleased },
  { type: INTERACTION_EVENTS.catalogDragStarted, plant },
  {
    type: INTERACTION_EVENTS.unplacedCropsMarked,
    bedId: 'bed-1',
    cropIds: ['crop-1'],
    unplacedInBed: selectedCropIds
  }
];

const DESTINATION_LOST = {
  type: INTERACTION_EVENTS.elementsLost,
  bedIds: new Set(['bed-2']),
  greenhouseIds: NO_IDS,
  cropIds: NO_IDS
} as const;

describe('transplant stages', () => {
  it('goes from choosing to done', () => {
    let state = buildSelectState({ selectedCropIds });

    for (const stage of STAGES) {
      state = reduceInteraction(state, {
        type: INTERACTION_EVENTS.transplantStageChanged,
        stage
      });
      expect(state).toEqual(buildTransplantState({ stage, selectedCropIds }));
    }
  });

  it.each([
    ['the select tool', buildSelectState({ selectedCropIds })],
    ['the brush', buildBrushState({ selectedCropIds })],
    ['the brush with a plant', buildBrushState({ plant, selectedCropIds })]
  ])('starts from %s without a plant', (_tool, state) => {
    const stage = TRANSPLANT_STAGES.choosing();

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.transplantStageChanged,
        stage
      })
    ).toEqual(buildTransplantState({ stage, selectedCropIds }));
  });

  it.each([
    ['without selected crops', buildSelectState()],
    ['during a catalog drag', buildCatalogDragState({ selectedCropIds })]
  ])('does not start %s', (_situation, state) => {
    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.transplantStageChanged,
        stage: TRANSPLANT_STAGES.choosing()
      })
    ).toBe(state);
  });

  it('is not reopened by a late answer after closing', () => {
    const state = buildSelectState({ selectedCropIds });

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.transplantStageChanged,
        stage: TRANSPLANT_STAGES.done()
      })
    ).toBe(state);
  });

  it('closes with the select tool, with or without the selection', () => {
    const state = buildTransplantState({ selectedCropIds });

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.transplantClosed,
        clearsSelection: false
      })
    ).toEqual(buildSelectState({ selectedCropIds }));
    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.transplantClosed,
        clearsSelection: true
      })
    ).toEqual(buildSelectState());
  });

  it('ignores closing without a transplant', () => {
    const state = buildSelectState({ selectedCropIds });

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.transplantClosed,
        clearsSelection: true
      })
    ).toBe(state);
  });
});

describe('events blocked during a transplant', () => {
  it.each(IGNORED_EVENTS)('ignores $type in every phase', (event) => {
    for (const stage of STAGES) {
      const state = buildTransplantState({ stage });

      expect(reduceInteraction(state, event)).toBe(state);
    }
  });
});

describe('losing the destination', () => {
  const withoutDestination = buildTransplantState({
    stage: TRANSPLANT_STAGES.choosing(buildTransplantSession(null))
  });

  it.each([
    [TRANSPLANT_PHASES.choosing, TRANSPLANT_STAGES.choosing()],
    [TRANSPLANT_PHASES.placing, TRANSPLANT_STAGES.placing()],
    [TRANSPLANT_PHASES.resolvingPending, TRANSPLANT_STAGES.resolvingPending()]
  ])('asks for another destination while %s', (_phase, stage) => {
    expect(
      reduceInteraction(buildTransplantState({ stage }), DESTINATION_LOST)
    ).toEqual(withoutDestination);
  });

  it.each([
    [TRANSPLANT_PHASES.submitting, TRANSPLANT_STAGES.submitting()],
    [TRANSPLANT_PHASES.done, TRANSPLANT_STAGES.done()]
  ])('changes nothing while %s', (_phase, stage) => {
    const state = buildTransplantState({ stage });

    expect(reduceInteraction(state, DESTINATION_LOST)).toBe(state);
  });

  it('goes on when another bed is lost', () => {
    const state = buildTransplantState({ stage: TRANSPLANT_STAGES.placing() });

    expect(
      reduceInteraction(state, {
        ...DESTINATION_LOST,
        bedIds: new Set(['bed-9'])
      })
    ).toBe(state);
  });
});
