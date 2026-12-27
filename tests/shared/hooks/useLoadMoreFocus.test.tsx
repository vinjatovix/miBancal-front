import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useLoadMoreFocus } from '../../../src/shared/hooks/useLoadMoreFocus';

function focusById(id: string): boolean {
  const element = document.getElementById(id);
  if (!element) return false;
  element.focus();
  return true;
}

function addButton(id: string): void {
  const button = document.createElement('button');
  button.id = id;
  document.body.append(button);
}

function renderLoadMore(loadedIds: readonly string[]) {
  const announceAdded = vi.fn((count: number) => `${count} more`);
  const loadNextIds = vi.fn(() => Promise.resolve(loadedIds));
  const view = renderHook(
    ({ visibleIds }: { visibleIds: readonly string[] }) =>
      useLoadMoreFocus({
        visibleIds,
        loadNextIds,
        focusItem: focusById,
        announceAdded
      }),
    { initialProps: { visibleIds: ['first'] } }
  );
  return { ...view, announceAdded };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('useLoadMoreFocus', () => {
  it('moves the focus to the first new id', async () => {
    ['first', 'second', 'third'].forEach(addButton);
    const { result } = renderLoadMore(['first', 'second', 'third']);

    await act(() => result.current.loadMore());

    expect(document.getElementById('second')).toHaveFocus();
  });

  it('announces how many items were added', async () => {
    const { result, announceAdded } = renderLoadMore([
      'first',
      'second',
      'third'
    ]);

    await act(() => result.current.loadMore());

    expect(announceAdded).toHaveBeenCalledWith(2);
    expect(result.current.announcement).toBe('2 more');
  });

  it('keeps the focus when nothing was added', async () => {
    ['opener', 'first'].forEach(addButton);
    document.getElementById('opener')?.focus();
    const { result } = renderLoadMore(['first']);

    await act(() => result.current.loadMore());

    expect(result.current.announcement).toBe('0 more');
    expect(document.getElementById('opener')).toHaveFocus();
  });

  it('does not take the focus back once it has moved it', async () => {
    ['first', 'second', 'elsewhere'].forEach(addButton);
    const { result, rerender } = renderLoadMore(['first', 'second']);
    await act(() => result.current.loadMore());
    expect(document.getElementById('second')).toHaveFocus();

    document.getElementById('elsewhere')?.focus();
    rerender({ visibleIds: ['first', 'second'] });

    expect(document.getElementById('elsewhere')).toHaveFocus();
  });

  it('waits for the next render when the new id is not in the document yet', async () => {
    addButton('first');
    const { result, rerender } = renderLoadMore(['first', 'second']);
    await act(() => result.current.loadMore());
    expect(document.body).toHaveFocus();

    addButton('second');
    rerender({ visibleIds: ['first', 'second'] });

    expect(document.getElementById('second')).toHaveFocus();
  });
});
