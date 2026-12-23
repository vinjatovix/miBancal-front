import { fireEvent, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ITEM_KINDS } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import type { LayoutInteractionState } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { scopesFor } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/shortcutScopes';
import { useLayoutKeyboardShortcuts } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutKeyboardShortcuts';
import {
  buildBedRotationState,
  buildBrushState,
  buildCropDragState,
  buildGroupDragState,
  buildItemDragState,
  buildMarqueeState,
  buildPlaceOneState,
  buildPositionState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState
} from '../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import { TRANSPLANT_STAGES } from '../../../../fixtures/transplantStageFixtures';
import {
  BED,
  calls,
  commandsFor
} from '../../../../test-utils/layoutCommandsHarness';

const plant = buildPlantListItem();
const selectedCropIds = new Set(['crop-1']);

function openPlan(state: LayoutInteractionState) {
  const plan = commandsFor(state);
  renderHook(() =>
    useLayoutKeyboardShortcuts({
      mode: state.activity.mode,
      setMode: vi.fn(),
      scopes: scopesFor(state, {
        isPlanVisible: true,
        isPatternBarVisible: true
      }),
      commands: plan.current.commands
    })
  );
  return {
    hasStepped: () =>
      plan.current.interaction.state !== state ||
      [calls.deselect, calls.endPlacement, calls.escapeTransplant].some(
        (call) => call.mock.calls.length > 0
      )
  };
}

describe('Escape held down on the plan', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['a bed drag', buildItemDragState()],
    ['a bed rotation', buildBedRotationState()],
    ['a marquee', buildMarqueeState()],
    ['a group drag', buildGroupDragState()],
    ['a crop drag', buildCropDragState()],
    ['a stroke', buildStrokeState()],
    ['the chosen plant', buildBrushState({ plant })],
    ['the remembered plant', buildSelectState({ plant })],
    ['the crops selected with the brush', buildBrushState({ selectedCropIds })],
    ['the selected crops', buildSelectState({ selectedCropIds })],
    ['the placement of a crop', buildPlaceOneState()],
    [
      'the placement of a transplant',
      buildTransplantState({ stage: TRANSPLANT_STAGES.placing() })
    ],
    [
      'the selected bed',
      buildPositionState({ item: { kind: ITEM_KINDS.bed, id: BED.id } })
    ]
  ])('keeps %s until a new press', (_name, state) => {
    const { hasStepped } = openPlan(state);

    const isUnhandled = fireEvent.keyDown(document.body, {
      key: 'Escape',
      repeat: true
    });
    expect(hasStepped()).toBe(false);
    expect(isUnhandled).toBe(false);

    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(hasStepped()).toBe(true);
  });
});
