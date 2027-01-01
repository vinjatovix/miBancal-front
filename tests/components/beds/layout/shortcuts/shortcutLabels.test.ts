import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ariaKeyShortcuts,
  shortcutLabels
} from '../../../../../src/components/beds/layout/shortcuts/shortcutMatching';
import {
  LAYOUT_SHORTCUT_IDS as IDS,
  type LayoutShortcutId
} from '../../../../../src/components/beds/layout/shortcuts/shortcutVocabulary';
import { stubUserAgent } from '../../../../test-utils/stubUserAgent';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('naming every key of a shortcut', () => {
  it.each<readonly [LayoutShortcutId, readonly string[]]>([
    [IDS.fitToView, ['F', '0']],
    [IDS.duplicateBed, ['D', 'Ctrl + D']],
    [IDS.deleteBed, ['Supr']],
    [IDS.moveFocusedBed, ['Flechas']]
  ])('lists the different keys of %s', (id, labels) => {
    expect(shortcutLabels(id)).toEqual(labels);
  });

  it.each<readonly [LayoutShortcutId, readonly string[]]>([
    [IDS.save, ['⌘ S']],
    [IDS.redo, ['⌘ Mayús Z']],
    [IDS.duplicateBed, ['D', '⌘ D']],
    [IDS.deleteBed, ['Supr']]
  ])('names the keys of %s as a Mac does', (id, labels) => {
    stubUserAgent('mac');

    expect(shortcutLabels(id)).toEqual(labels);
  });

  it.each<readonly [LayoutShortcutId, readonly string[]]>([
    [IDS.save, ['Ctrl + S']],
    [IDS.redo, ['Ctrl + Mayús + Z']],
    [IDS.duplicateBed, ['D', 'Ctrl + D']],
    [IDS.deleteBed, ['Supr']]
  ])('names the keys of %s as Windows does', (id, labels) => {
    stubUserAgent('windows');

    expect(shortcutLabels(id)).toEqual(labels);
  });

  it.each(['mac', 'windows'] as const)(
    'announces both ways to save on %s',
    (system) => {
      stubUserAgent(system);

      expect(ariaKeyShortcuts(IDS.save)).toBe('Control+S Meta+S');
    }
  );
});
