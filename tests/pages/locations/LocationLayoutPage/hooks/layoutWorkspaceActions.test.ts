import { describe, expect, it, vi } from 'vitest';

import { SAVE_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import type { LayoutInteractionState } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { resolveWorkspaceActions } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutWorkspaceActions';
import {
  buildItemDragState,
  buildPositionState,
  buildSelectState,
  buildStrokeState
} from '../../../../fixtures/layoutInteractionFixtures';

const NOTHING_SAVED = { placements: 0, planting: 0 };

function resolveActions(
  current: LayoutInteractionState,
  { rendered = current, isSavingNorth = false } = {}
) {
  const savePlacements = vi.fn();
  const savePlanting = vi.fn();
  const actions = resolveWorkspaceActions({
    interaction: {
      state: rendered,
      getState: () => current,
      dispatch: vi.fn()
    },
    isSavingNorth,
    editor: {
      mode: current.activity.mode,
      dirty: true,
      save: savePlacements
    } as never,
    placement: { hasChanges: true } as never,
    onSavePlanting: savePlanting,
    onDiscardPlanting: vi.fn()
  });
  return { actions, savePlacements, savePlanting };
}

function saveWith(...params: Parameters<typeof resolveActions>) {
  const { actions, savePlacements, savePlanting } = resolveActions(...params);
  actions.onSave();
  return {
    placements: savePlacements.mock.calls.length,
    planting: savePlanting.mock.calls.length
  };
}

describe('resolveWorkspaceActions', () => {
  it.each([
    ['the beds', buildPositionState(), { placements: 1, planting: 0 }],
    ['the crops', buildSelectState(), { placements: 0, planting: 1 }]
  ])('saves %s once when the plan is at rest', (_what, state, saved) => {
    expect(saveWith(state)).toEqual(saved);
  });

  it.each([
    ['a bed is being dragged', buildItemDragState()],
    ['a stroke is being drawn', buildStrokeState()],
    [
      'the plan is being saved',
      buildPositionState({ saving: SAVE_PHASES.saving })
    ]
  ])('does not save while %s', (_when, state) => {
    expect(saveWith(state)).toEqual(NOTHING_SAVED);
  });

  it('reads the gesture that started after the last render', () => {
    expect(
      saveWith(buildItemDragState(), { rendered: buildPositionState() })
    ).toEqual(NOTHING_SAVED);
  });

  it('does not save while the north is being saved', () => {
    expect(saveWith(buildPositionState(), { isSavingNorth: true })).toEqual(
      NOTHING_SAVED
    );
  });

  it.each([
    [SAVE_PHASES.idle, false],
    [SAVE_PHASES.saving, true],
    [SAVE_PHASES.savedReloading, true],
    [SAVE_PHASES.savedAwaitingReload, false],
    [SAVE_PHASES.failedAwaitingReload, false]
  ])('in the phase %s reports a save in progress: %s', (saving, expected) => {
    const { actions } = resolveActions(buildPositionState({ saving }));

    expect(actions.saving).toBe(expected);
  });
});
