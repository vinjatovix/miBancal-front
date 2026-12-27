import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useTabScrollMemory } from '../../../../src/pages/journal/hooks/useTabScrollMemory';
import type { JournalLayout } from '../../../../src/pages/journal/utils/journalRegion';
import type { JournalTab } from '../../../../src/pages/journal/utils/journalSearch';

interface Props {
  readonly tab: JournalTab;
  readonly layout: JournalLayout;
}

let scrollTo: ReturnType<typeof vi.spyOn>;

function setPageScroll(y: number) {
  Object.defineProperty(window, 'scrollY', {
    configurable: true,
    writable: true,
    value: y
  });
}

function scrollPageTo(y: number) {
  setPageScroll(y);
  window.dispatchEvent(new Event('scroll'));
}

beforeEach(() => {
  setPageScroll(0);
  scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
});

afterEach(() => {
  scrollTo.mockRestore();
});

function renderMemory(initial: Props) {
  return renderHook(
    (props: Props) => useTabScrollMemory(props.tab, props.layout),
    {
      initialProps: initial
    }
  );
}

describe('useTabScrollMemory', () => {
  it('opens a tab for the first time at the top', () => {
    const { rerender } = renderMemory({ tab: 'log', layout: 'tabs' });
    scrollPageTo(400);

    rerender({ tab: 'agenda', layout: 'tabs' });

    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
  });

  it('restores the scroll of the tab it opens again', () => {
    const { rerender } = renderMemory({ tab: 'log', layout: 'tabs' });
    scrollPageTo(400);
    rerender({ tab: 'agenda', layout: 'tabs' });
    scrollPageTo(120);

    rerender({ tab: 'log', layout: 'tabs' });
    expect(scrollTo).toHaveBeenLastCalledWith(0, 400);

    rerender({ tab: 'agenda', layout: 'tabs' });
    expect(scrollTo).toHaveBeenLastCalledWith(0, 120);
  });

  it('restores the scroll the tab had before the new tab shortened the page', () => {
    const { rerender } = renderMemory({ tab: 'log', layout: 'tabs' });
    scrollPageTo(400);
    setPageScroll(100);
    rerender({ tab: 'agenda', layout: 'tabs' });

    rerender({ tab: 'log', layout: 'tabs' });

    expect(scrollTo).toHaveBeenLastCalledWith(0, 400);
  });

  it('does not scroll on the first render', () => {
    renderMemory({ tab: 'agenda', layout: 'tabs' });

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('neither reads nor writes the scroll in the split view', () => {
    const { rerender } = renderMemory({ tab: 'log', layout: 'split' });
    const read = vi.fn(() => 300);
    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      get: read,
      set: vi.fn()
    });

    window.dispatchEvent(new Event('scroll'));
    rerender({ tab: 'agenda', layout: 'split' });

    expect(read).not.toHaveBeenCalled();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
