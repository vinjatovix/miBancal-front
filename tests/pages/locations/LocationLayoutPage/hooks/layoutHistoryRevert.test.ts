import { describe, expect, it, vi } from 'vitest';

import {
  revertEditAction,
  type RevertDraftOperations
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutHistoryRevert';

import { EDIT_ACTIONS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditHistory';

function buildOps(): RevertDraftOperations {
  return {
    moveCrop: vi.fn(),
    moveCrops: vi.fn(),
    clearMoves: vi.fn(),
    removeCrops: vi.fn(),
    restoreCrops: vi.fn(),
    setCropStatuses: vi.fn(),
    correctCrops: vi.fn(),
    findCrop: vi.fn(() => null)
  };
}

describe('revertEditAction with place-unplaced', () => {
  const placements = [
    { cropId: 'crop-1', position: { x: 1, y: 2 } },
    { cropId: 'crop-2', position: { x: 3, y: 4 } }
  ];

  it('clears the moves of the placed crops on undo', () => {
    const ops = buildOps();

    revertEditAction({ type: EDIT_ACTIONS.placeUnplaced, placements }, ops);

    expect(ops.clearMoves).toHaveBeenCalledWith(['crop-1', 'crop-2']);
  });

  it('moves the crops to their positions again on redo', () => {
    const ops = buildOps();

    const redo = revertEditAction(
      { type: EDIT_ACTIONS.placeUnplaced, placements },
      ops
    );
    redo?.();

    expect(ops.moveCrops).toHaveBeenCalledWith([
      { id: 'crop-1', position: { x: 1, y: 2 } },
      { id: 'crop-2', position: { x: 3, y: 4 } }
    ]);
  });
});
