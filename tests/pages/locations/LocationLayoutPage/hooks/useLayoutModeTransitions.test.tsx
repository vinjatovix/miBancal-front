import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { LayoutMode } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  useLayoutModeTransitions,
  type UseLayoutModeTransitionsParams
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutModeTransitions';

function buildParams(mode: LayoutMode, hasPlantingChanges: boolean) {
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
