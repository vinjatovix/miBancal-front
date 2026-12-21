import { fireEvent, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  useLocationLayoutShortcuts,
  type UseLocationLayoutShortcutsParams
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationLayoutShortcuts';

function setup(
  placementOverrides: Record<string, unknown> = {},
  overrides: Partial<UseLocationLayoutShortcutsParams> = {}
) {
  const placement = {
    selectedCropCount: 1,
    duplicateSelectedCrops: vi.fn(),
    deleteSelectedCrops: vi.fn(),
    clearSelection: vi.fn(),
    setToolMode: vi.fn(),
    duplicateBlockedReason: undefined,
    ...placementOverrides
  };
  const editor = {
    mode: 'plants',
    save: vi.fn(),
    dirty: false,
    saving: false,
    deselectBed: vi.fn()
  };
  renderHook(() =>
    useLocationLayoutShortcuts({
      editor: editor as never,
      placement: placement as never,
      selectedBedId: null,
      onModeChange: vi.fn(),
      onRequestDeleteBed: vi.fn(),
      onFitToView: vi.fn(),
      ...overrides
    })
  );
  return placement;
}

describe('useLocationLayoutShortcuts with unplaced crops', () => {
  it('does not duplicate on Ctrl+D with an unplaced crop selected', () => {
    const placement = setup({
      duplicateBlockedReason:
        'Coloca los cultivos sin sitio antes de duplicarlos'
    });

    fireEvent.keyDown(window, { key: 'd', ctrlKey: true });

    expect(placement.duplicateSelectedCrops).not.toHaveBeenCalled();
  });

  it('duplicates on Ctrl+D without unplaced crops', () => {
    const placement = setup();

    fireEvent.keyDown(window, { key: 'd', ctrlKey: true });

    expect(placement.duplicateSelectedCrops).toHaveBeenCalledTimes(1);
  });

  it('cancels the unplaced placement on Escape and keeps the selection', () => {
    const onCancelUnplacedPlacement = vi.fn();
    const placement = setup(
      {},
      { isPlacingUnplaced: true, onCancelUnplacedPlacement }
    );

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onCancelUnplacedPlacement).toHaveBeenCalledTimes(1);
    expect(placement.clearSelection).not.toHaveBeenCalled();
  });
});
