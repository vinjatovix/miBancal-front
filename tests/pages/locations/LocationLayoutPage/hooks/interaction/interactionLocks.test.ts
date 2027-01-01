import { describe, expect, it } from 'vitest';

import {
  areModesLocked,
  areToolsLocked,
  isCatalogLocked,
  isCropSelectLocked,
  isHoleCardLocked,
  isPatternLocked
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { type LayoutInteractionState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { TRANSPLANT_PHASES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import {
  buildBedRotationState,
  buildBrushState,
  buildCatalogDragState,
  buildGroupDragState,
  buildItemDragState,
  buildMarqueeState,
  buildPositionState,
  buildReadState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState,
  buildUnplacedStrokeState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { TRANSPLANT_STAGES } from '../../../../../fixtures/transplantStageFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem();
const selectedCropIds: ReadonlySet<string> = new Set(['crop-1']);

const NOTHING_LOCKED = {
  modes: false,
  tools: false,
  catalog: false,
  cropSelect: false,
  patterns: false,
  holeCard: false
};

const EVERYTHING_LOCKED = {
  modes: true,
  tools: true,
  catalog: true,
  cropSelect: true,
  patterns: true,
  holeCard: true
};

function locksOf(state: LayoutInteractionState | undefined) {
  return {
    modes: areModesLocked(state),
    tools: areToolsLocked(state),
    catalog: isCatalogLocked(state),
    cropSelect: isCropSelectLocked(state),
    patterns: isPatternLocked(state),
    holeCard: isHoleCardLocked(state)
  };
}

describe('interaction locks', () => {
  it.each([
    ['reading', buildReadState()],
    ['positioning', buildPositionState()],
    ['dragging a bed', buildItemDragState()],
    ['rotating a bed', buildBedRotationState()],
    ['selecting', buildSelectState()],
    ['selecting with crops selected', buildSelectState({ selectedCropIds })],
    ['drawing a marquee', buildMarqueeState()],
    ['dragging a group', buildGroupDragState()],
    ['brushing without a plant', buildBrushState()],
    ['brushing with a plant', buildBrushState({ plant })],
    ['brushing with crops selected', buildBrushState({ selectedCropIds })],
    ['stroking', buildStrokeState()],
    ['dragging a plant from the catalog', buildCatalogDragState()],
    ['a component without a state', undefined]
  ])('locks nothing while %s', (_situation, state) => {
    expect(locksOf(state)).toEqual(NOTHING_LOCKED);
  });

  it('locks the patterns and the crop selection while stroking marked crops', () => {
    expect(locksOf(buildUnplacedStrokeState())).toEqual({
      ...NOTHING_LOCKED,
      cropSelect: true,
      patterns: true
    });
  });

  it.each([
    [TRANSPLANT_PHASES.choosing, TRANSPLANT_STAGES.choosing()],
    [TRANSPLANT_PHASES.done, TRANSPLANT_STAGES.done()]
  ])(
    'locks everything but the crop selection behind the dialog while %s',
    (_phase, stage) => {
      expect(locksOf(buildTransplantState({ stage }))).toEqual({
        ...EVERYTHING_LOCKED,
        cropSelect: false
      });
    }
  );

  it('leaves only the patterns free while placing a transplant', () => {
    expect(
      locksOf(buildTransplantState({ stage: TRANSPLANT_STAGES.placing() }))
    ).toEqual({ ...EVERYTHING_LOCKED, patterns: false });
  });

  it.each([
    ['drawing a stroke of', TRANSPLANT_STAGES.drawing()],
    [TRANSPLANT_PHASES.submitting, TRANSPLANT_STAGES.submitting()],
    ['asking about the crops left of', TRANSPLANT_STAGES.resolvingPending()]
  ])('locks everything while %s a transplant', (_phase, stage) => {
    expect(locksOf(buildTransplantState({ stage }))).toEqual(EVERYTHING_LOCKED);
  });
});
