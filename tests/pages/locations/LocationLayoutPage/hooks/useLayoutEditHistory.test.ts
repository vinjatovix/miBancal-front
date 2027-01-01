import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { revertPlacementAction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlacementRevert';
import {
  useLayoutEditHistory,
  type EditAction,
  type LayoutEditHistory
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditHistory';

const moveCrop: EditAction = {
  type: 'move-crop',
  cropId: 'crop-1',
  from: { x: 1, y: 1 },
  to: { x: 2, y: 2 }
};

const plant: EditAction = {
  type: 'plant',
  cropIds: ['crop-a', 'crop-b'],
  bedId: 'bed-1'
};

const removeCrop: EditAction = {
  type: 'remove-crop',
  bedId: 'bed-1',
  crops: [],
  removal: { reason: 'mistake' }
};

const moveBed: EditAction = {
  type: 'move-bed',
  bedId: 'bed-1',
  from: { position: { x: 0, y: 0 }, rotation: 0 },
  to: { position: { x: 10, y: 10 }, rotation: 0 }
};

const placeBed: EditAction = {
  type: 'place-bed',
  bedId: 'bed-2',
  from: { position: null, rotation: 0 }
};

function setup() {
  const onRevert = vi.fn();
  const utils = renderHook(() => useLayoutEditHistory({ onRevert }));
  return { ...utils, onRevert };
}

describe('useLayoutEditHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('starts empty and cannot undo', () => {
    const { result } = setup();
    expect(result.current.canUndo).toBe(false);
    expect(result.current.entries).toHaveLength(0);
  });

  it('pushes actions of every supported type and enables undo', () => {
    const { result } = setup();
    act(() => result.current.push(moveCrop));
    act(() => result.current.push(plant));
    act(() => result.current.push(removeCrop));
    act(() => result.current.push(moveBed));
    act(() => result.current.push(placeBed));
    expect(result.current.entries).toHaveLength(5);
    expect(result.current.canUndo).toBe(true);
  });

  it('reverts bed actions last-in-first-out', () => {
    const { result, onRevert } = setup();
    act(() => result.current.push(placeBed));
    act(() => result.current.push(moveBed));

    act(() => result.current.undo());
    expect(onRevert).toHaveBeenLastCalledWith(moveBed);

    act(() => result.current.undo());
    expect(onRevert).toHaveBeenLastCalledWith(placeBed);
    expect(result.current.canUndo).toBe(false);
  });

  it('undoes actions in last-in-first-out order, reverting each one', () => {
    const { result, onRevert } = setup();
    act(() => result.current.push(plant));
    act(() => result.current.push(moveCrop));

    act(() => result.current.undo());
    expect(onRevert).toHaveBeenLastCalledWith(moveCrop);
    expect(result.current.entries).toHaveLength(1);

    act(() => result.current.undo());
    expect(onRevert).toHaveBeenLastCalledWith(plant);
    expect(result.current.entries).toHaveLength(0);
    expect(result.current.canUndo).toBe(false);
  });

  it('does nothing when undo is called on an empty stack', () => {
    const { result, onRevert } = setup();
    act(() => result.current.undo());
    expect(onRevert).not.toHaveBeenCalled();
    expect(result.current.canUndo).toBe(false);
  });

  it('clears the stack without reverting when saved', () => {
    const { result, onRevert } = setup();
    act(() => result.current.push(plant));
    act(() => result.current.push(moveCrop));
    act(() => result.current.clear());
    expect(result.current.entries).toHaveLength(0);
    expect(result.current.canUndo).toBe(false);
    expect(onRevert).not.toHaveBeenCalled();
  });

  it('resets the stack without reverting when discarded', () => {
    const { result, onRevert } = setup();
    act(() => result.current.push(removeCrop));
    act(() => result.current.reset());
    expect(result.current.entries).toHaveLength(0);
    expect(result.current.canUndo).toBe(false);
    expect(onRevert).not.toHaveBeenCalled();
  });

  it('starts with nothing to redo', () => {
    const { result } = setup();
    expect(result.current.canRedo).toBe(false);
  });

  it('moves an undone action onto the redo stack and enables redo', () => {
    const { result } = setup();
    act(() => result.current.push(plant));
    act(() => result.current.undo());
    expect(result.current.canRedo).toBe(true);
    expect(result.current.canUndo).toBe(false);
  });

  it('replays the reapply handler and restores the entry on redo', () => {
    const reapply = vi.fn();
    const onRevert = vi.fn().mockReturnValue(reapply);
    const { result } = renderHook(() => useLayoutEditHistory({ onRevert }));

    act(() => result.current.push(moveBed));
    act(() => result.current.undo());
    act(() => result.current.redo());

    expect(reapply).toHaveBeenCalledTimes(1);
    expect(result.current.entries).toEqual([moveBed]);
    expect(result.current.canRedo).toBe(false);
    expect(result.current.canUndo).toBe(true);
  });

  it('does nothing when redo is called on an empty redo stack', () => {
    const reapply = vi.fn();
    const onRevert = vi.fn().mockReturnValue(reapply);
    const { result } = renderHook(() => useLayoutEditHistory({ onRevert }));

    act(() => result.current.redo());

    expect(reapply).not.toHaveBeenCalled();
    expect(result.current.canRedo).toBe(false);
  });

  it('clears the redo stack when a new action is pushed', () => {
    const { result } = setup();
    act(() => result.current.push(plant));
    act(() => result.current.undo());
    act(() => result.current.push(moveCrop));
    expect(result.current.canRedo).toBe(false);
  });

  it.each([
    ['clear', (history: LayoutEditHistory) => history.clear()],
    ['reset', (history: LayoutEditHistory) => history.reset()]
  ])('clears the redo stack on %s', (_name, action) => {
    const { result } = setup();
    act(() => result.current.push(plant));
    act(() => result.current.undo());
    act(() => action(result.current));
    expect(result.current.canRedo).toBe(false);
  });
});

describe('useLayoutEditHistory move-group', () => {
  const moveGroup: EditAction = {
    type: 'move-group',
    moves: [
      {
        id: 'gh-1',
        from: { position: { x: 0, y: 0 }, rotation: 0 },
        to: { position: { x: 100, y: 0 }, rotation: 0 }
      },
      {
        id: 'bed-1',
        from: { position: { x: 10, y: 10 }, rotation: 90 },
        to: { position: { x: 110, y: 10 }, rotation: 90 }
      }
    ]
  };

  it('undoes every move with one placeMany call and redoes them with another', () => {
    const placeMany = vi.fn();
    const { result } = renderHook(() =>
      useLayoutEditHistory({
        onRevert: (action) =>
          revertPlacementAction(action, {
            placeMany,
            current: () => ({ position: null, rotation: 0 })
          })
      })
    );

    act(() => result.current.push(moveGroup));
    act(() => result.current.undo());

    expect(placeMany).toHaveBeenCalledTimes(1);
    expect(placeMany).toHaveBeenLastCalledWith([
      { id: 'gh-1', placement: { position: { x: 0, y: 0 }, rotation: 0 } },
      { id: 'bed-1', placement: { position: { x: 10, y: 10 }, rotation: 90 } }
    ]);

    act(() => result.current.redo());

    expect(placeMany).toHaveBeenCalledTimes(2);
    expect(placeMany).toHaveBeenLastCalledWith([
      { id: 'gh-1', placement: { position: { x: 100, y: 0 }, rotation: 0 } },
      {
        id: 'bed-1',
        placement: { position: { x: 110, y: 10 }, rotation: 90 }
      }
    ]);
  });

  it('stacks the placement of an unplaced crop, undoes and redoes it', () => {
    const reapply = vi.fn();
    const onRevert = vi.fn(() => reapply);
    const { result } = renderHook(() => useLayoutEditHistory({ onRevert }));
    const placeUnplaced: EditAction = {
      type: 'place-unplaced',
      placements: [{ cropId: 'crop-9', position: { x: 4, y: 5 } }]
    };

    act(() => result.current.push(placeUnplaced));
    expect(result.current.entries).toEqual([placeUnplaced]);

    act(() => result.current.undo());
    expect(onRevert).toHaveBeenCalledWith(placeUnplaced);

    act(() => result.current.redo());
    expect(reapply).toHaveBeenCalledTimes(1);
  });

  it('keeps both stacks while the plan is locked and still empties them', () => {
    let locked = false;
    const onRevert = vi.fn();
    const { result } = renderHook(() =>
      useLayoutEditHistory({ onRevert, isLocked: () => locked })
    );
    act(() => result.current.push(moveCrop));
    act(() => result.current.push(plant));
    act(() => result.current.undo());
    onRevert.mockClear();
    locked = true;

    act(() => {
      result.current.push(removeCrop);
      result.current.undo();
      result.current.redo();
    });

    expect(result.current.entries).toEqual([moveCrop]);
    expect(result.current.canRedo).toBe(true);
    expect(onRevert).not.toHaveBeenCalled();

    act(() => result.current.clear());

    expect(result.current.canUndo).toBe(false);
    expect(result.current.canRedo).toBe(false);
  });
});
