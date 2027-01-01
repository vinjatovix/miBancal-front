import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { LayoutMode } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  useLayoutModeTransitions,
  type UseLayoutModeTransitionsParams
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutModeTransitions';
import { SAVE_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { buildBrushState } from '../../../../fixtures/layoutInteractionFixtures';

function buildParams(
  mode: LayoutMode,
  hasPlantingChanges: boolean,
  interactionState = buildBrushState()
) {
  const editor = {
    mode,
    dirty: true,
    discard: vi.fn(),
    cancelDiscard: vi.fn(),
    promptDiscard: vi.fn()
  };
  const placement = {
    hasChanges: hasPlantingChanges,
    discardChanges: vi.fn(),
    reset: vi.fn(),
    clearSelection: vi.fn()
  };
  const modeController = { enterPlanting: vi.fn(), setMode: vi.fn() };
  const params = {
    interaction: { getState: () => interactionState },
    editor,
    placement,
    modeController,
    selectedBedId: null
  } as unknown as UseLayoutModeTransitionsParams;
  return { params, editor, placement, modeController };
}

describe('useLayoutModeTransitions.discardPendingChanges', () => {
  it('discards the layout draft and the pending sowings without changing the mode', () => {
    const { params, editor, placement, modeController } = buildParams(
      'position',
      true
    );
    const { result } = renderHook(() => useLayoutModeTransitions(params));

    act(() => result.current.discardPendingChanges());

    expect(editor.discard).toHaveBeenCalledTimes(1);
    expect(editor.cancelDiscard).toHaveBeenCalledTimes(1);
    expect(placement.discardChanges).toHaveBeenCalledTimes(1);
    expect(modeController.setMode).not.toHaveBeenCalled();
    expect(modeController.enterPlanting).not.toHaveBeenCalled();
    expect(editor.mode).toBe('position');
  });

  it('clears the pending leave of the sowing mode', () => {
    const { params } = buildParams('plants', true);
    const { result } = renderHook(() => useLayoutModeTransitions(params));

    act(() => result.current.handleModeChange('read'));
    expect(result.current.isLeavePlantingOpen).toBe(true);

    act(() => result.current.discardPendingChanges());

    expect(result.current.isLeavePlantingOpen).toBe(false);
  });
});

describe('useLayoutModeTransitions during a save', () => {
  it.each(['plants', 'position'] as const)(
    'asks nothing and stays in the mode %s with changes',
    (mode) => {
      const cancelGesture = vi.fn();
      const { params, editor, placement, modeController } = buildParams(
        mode,
        true,
        buildBrushState({ saving: SAVE_PHASES.saving })
      );
      const { result } = renderHook(() =>
        useLayoutModeTransitions({ ...params, cancelGesture })
      );

      act(() => result.current.handleModeChange('read'));
      act(() => result.current.openDiscardPlanting());

      expect(result.current.isLeavePlantingOpen).toBe(false);
      expect(result.current.isDiscardPlantingOpen).toBe(false);
      expect(editor.promptDiscard).not.toHaveBeenCalled();
      expect(cancelGesture).not.toHaveBeenCalled();
      expect(placement.reset).not.toHaveBeenCalled();
      expect(modeController.setMode).not.toHaveBeenCalled();
    }
  );
});
