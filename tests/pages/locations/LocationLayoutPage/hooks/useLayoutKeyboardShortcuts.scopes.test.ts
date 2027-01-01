import { fireEvent, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  LAYOUT_SHORTCUT_IDS,
  SHORTCUT_SCOPES,
  type ShortcutScope
} from '../../../../../src/components/beds/layout/shortcuts/shortcutVocabulary';
import { LAYOUT_MODES } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { useLayoutKeyboardShortcuts } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutKeyboardShortcuts';

const rotate = vi.fn();
const fit = vi.fn();
const save = vi.fn();

function renderShortcuts(...scopes: readonly ShortcutScope[]): void {
  renderHook(() =>
    useLayoutKeyboardShortcuts({
      mode: LAYOUT_MODES.position,
      setMode: vi.fn(),
      scopes,
      commands: {
        [LAYOUT_SHORTCUT_IDS.rotateBed]: { run: rotate, isBlocked: false },
        [LAYOUT_SHORTCUT_IDS.fitToView]: { run: fit, isBlocked: false },
        [LAYOUT_SHORTCUT_IDS.save]: { run: save, isBlocked: true }
      }
    })
  );
}

function openDialog(): HTMLElement {
  const dialog = document.createElement('div');
  dialog.setAttribute('aria-modal', 'true');
  document.body.append(dialog);
  return dialog;
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('useLayoutKeyboardShortcuts with scopes', () => {
  it('runs only the shortcuts of the given scopes', () => {
    renderShortcuts(SHORTCUT_SCOPES.viewport);

    fireEvent.keyDown(document.body, { key: 'r' });
    fireEvent.keyDown(document.body, { key: 'f' });

    expect(rotate).not.toHaveBeenCalled();
    expect(fit).toHaveBeenCalledOnce();
  });

  it('prevents the browser action only for an active shortcut', () => {
    renderShortcuts(SHORTCUT_SCOPES.viewport, SHORTCUT_SCOPES.save);

    expect(fireEvent.keyDown(document.body, { key: 'f' })).toBe(false);
    expect(fireEvent.keyDown(document.body, { key: 'r' })).toBe(true);
    expect(fireEvent.keyDown(document.body, { key: 'f', ctrlKey: true })).toBe(
      true
    );
  });

  it('keeps a blocked shortcut away from the browser without running it', () => {
    renderShortcuts(SHORTCUT_SCOPES.save);

    expect(fireEvent.keyDown(document.body, { key: 's', ctrlKey: true })).toBe(
      false
    );
    expect(save).not.toHaveBeenCalled();
  });

  it('ignores a key pressed with a dialog that closes on that same key', () => {
    renderShortcuts(SHORTCUT_SCOPES.viewport);
    const dialog = openDialog();
    const closeFirst = () => dialog.remove();
    document.addEventListener('keydown', closeFirst);

    fireEvent.keyDown(document.body, { key: 'f' });
    document.removeEventListener('keydown', closeFirst);

    expect(dialog.isConnected).toBe(false);
    expect(fit).not.toHaveBeenCalled();

    fireEvent.keyDown(document.body, { key: 'f' });
    expect(fit).toHaveBeenCalledOnce();
  });

  it('repeats the action while the key is held', () => {
    renderShortcuts(SHORTCUT_SCOPES.positionBed);

    fireEvent.keyDown(document.body, { key: 'r' });
    fireEvent.keyDown(document.body, { key: 'r', repeat: true });
    fireEvent.keyDown(document.body, { key: 'r', repeat: true });

    expect(rotate).toHaveBeenCalledTimes(3);
  });
});
