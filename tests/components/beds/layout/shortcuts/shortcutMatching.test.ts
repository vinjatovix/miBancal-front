import { describe, expect, it } from 'vitest';

import {
  LAYOUT_SHORTCUT_IDS as IDS,
  SHORTCUT_GROUPS,
  SHORTCUT_SCOPES as SCOPES,
  type LayoutShortcutId
} from '../../../../../src/components/beds/layout/shortcuts/shortcutVocabulary';
import {
  ariaKeyShortcuts,
  isReservedKey,
  matchesShortcut,
  resolveShortcut,
  shortcutLabel,
  shortcutsByGroup
} from '../../../../../src/components/beds/layout/shortcuts/shortcutMatching';

function press(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  return new KeyboardEvent('keydown', { key, ...init });
}

const MODIFIERS: readonly KeyboardEventInit[] = [
  { ctrlKey: true },
  { metaKey: true },
  { altKey: true }
];

describe('matching a key press', () => {
  it.each([
    [IDS.rotateBed, 'r'],
    [IDS.readMode, '1'],
    [IDS.deleteBed, 'Delete']
  ])('matches %s only without modifiers', (id, key) => {
    expect(matchesShortcut(press(key), id)).toBe(true);
    MODIFIERS.forEach((modifier) =>
      expect(matchesShortcut(press(key, modifier), id)).toBe(false)
    );
  });

  it('matches a letter typed in upper case', () => {
    expect(matchesShortcut(press('R'), IDS.rotateBed)).toBe(true);
  });

  it.each([
    ['[', IDS.turnBack],
    [']', IDS.turnForward]
  ])('matches %s typed with a modifier', (key, id) => {
    expect(
      matchesShortcut(press(key, { ctrlKey: true, altKey: true }), id)
    ).toBe(true);
    expect(matchesShortcut(press(key, { altKey: true }), id)).toBe(true);
  });

  it.each([{ ctrlKey: true }, { metaKey: true }])(
    'tells undo from redo by the shift key with %o',
    (mod) => {
      const undo = press('z', mod);
      const redo = press('Z', { ...mod, shiftKey: true });

      expect(matchesShortcut(undo, IDS.undo)).toBe(true);
      expect(matchesShortcut(undo, IDS.redo)).toBe(false);
      expect(matchesShortcut(redo, IDS.redo)).toBe(true);
      expect(matchesShortcut(redo, IDS.undo)).toBe(false);
    }
  );

  it.each(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])(
    'matches %s with and without shift',
    (key) => {
      expect(matchesShortcut(press(key), IDS.moveFocusedBed)).toBe(true);
      expect(
        matchesShortcut(press(key, { shiftKey: true }), IDS.moveFocusedBed)
      ).toBe(true);
    }
  );

  it('does not match a combination typed with alt', () => {
    const event = press('s', { ctrlKey: true, altKey: true });

    expect(matchesShortcut(event, IDS.save)).toBe(false);
  });
});

describe('resolving the active shortcut', () => {
  it('finds the shortcut of the active scope', () => {
    const event = press('t');

    expect(resolveShortcut(event, [SCOPES.selectedCrops])?.id).toBe(
      IDS.transplantCrops
    );
    expect(resolveShortcut(event, [SCOPES.brushPatterns])?.id).toBe(
      IDS.staggeredPattern
    );
  });

  it('finds nothing without an active scope', () => {
    expect(resolveShortcut(press('t'), [])).toBeNull();
    expect(resolveShortcut(press('t'), [SCOPES.modes])).toBeNull();
  });
});

describe('moving the view with the keyboard', () => {
  const scopes = [SCOPES.viewport, SCOPES.panels];
  const resolve = (key: string, init?: KeyboardEventInit) =>
    resolveShortcut(press(key, init), scopes)?.id ?? null;

  it.each<readonly [string, KeyboardEventInit, LayoutShortcutId | null]>([
    ['+', {}, IDS.zoomIn],
    ['+', { shiftKey: true }, IDS.zoomIn],
    ['+', { code: 'NumpadAdd' }, IDS.zoomIn],
    ['-', {}, IDS.zoomOut],
    ['-', { code: 'NumpadSubtract' }, IDS.zoomOut],
    ['=', {}, null],
    ['=', { shiftKey: true }, null],
    ['f', {}, IDS.fitToView],
    ['F', {}, IDS.fitToView],
    ['F', { shiftKey: true }, IDS.fullscreen],
    ['f', { shiftKey: true }, IDS.fullscreen]
  ])('resolves %s with %o to %s', (key, init, id) => {
    expect(resolve(key, init)).toBe(id);
  });

  it.each(['+', '-', '0'])(
    'leaves the zoom of the browser on %s with Ctrl or Command',
    (key) => {
      expect(resolve(key, { ctrlKey: true })).toBeNull();
      expect(resolve(key, { metaKey: true })).toBeNull();
      expect(resolve(key, { ctrlKey: true, shiftKey: true })).toBeNull();
      expect(resolve(key, { metaKey: true, shiftKey: true })).toBeNull();
    }
  );
});

describe('reserving a key without an action', () => {
  it.each([{ ctrlKey: true }, { metaKey: true }])(
    'reserves D with %o while the brush has crops highlighted',
    (modifiers) => {
      const event = press('d', modifiers);

      expect(isReservedKey(event, [SCOPES.brushCrops])).toBe(true);
      expect(resolveShortcut(event, [SCOPES.brushCrops])).toBeNull();
      expect(isReservedKey(event, [SCOPES.brushPatterns])).toBe(false);
    }
  );

  it.each(['d', 'Delete', 'Backspace'])('does not reserve %s alone', (key) => {
    expect(isReservedKey(press(key), [SCOPES.brushCrops])).toBe(false);
  });
});

describe('naming a shortcut', () => {
  it.each<readonly [LayoutShortcutId, string, string]>([
    [IDS.rotateBed, 'R', 'R'],
    [IDS.deleteBed, 'Supr', 'Delete'],
    [IDS.escape, 'Esc', 'Escape'],
    [IDS.zoomIn, '+', 'Plus'],
    [IDS.zoomOut, '−', '-'],
    [IDS.fullscreen, 'Mayús + F', 'Shift+F'],
    [IDS.save, 'Ctrl + S', 'Control+S Meta+S'],
    [IDS.duplicateBed, 'D', 'D Control+D Meta+D'],
    [IDS.redo, 'Ctrl + Mayús + Z', 'Control+Shift+Z Meta+Shift+Z']
  ])('shows and announces %s', (id, label, announced) => {
    expect(shortcutLabel(id)).toBe(label);
    expect(ariaKeyShortcuts(id)).toBe(announced);
  });

  it('names the arrows together', () => {
    expect(shortcutLabel(IDS.moveFocusedBed)).toBe('Flechas');
  });

  it('groups every shortcut in the order of the help', () => {
    const sections = shortcutsByGroup();

    expect(sections.map(({ group }) => group)).toEqual(
      Object.values(SHORTCUT_GROUPS)
    );
    expect(
      sections
        .flatMap(({ shortcuts }) => shortcuts.map(({ id }) => id))
        .toSorted((left, right) => left.localeCompare(right))
    ).toEqual(
      Object.values(IDS).toSorted((left, right) => left.localeCompare(right))
    );
  });
});
