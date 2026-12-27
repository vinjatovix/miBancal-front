import { describe, expect, it } from 'vitest';

import { shortcutLabels } from '../../../../../src/components/beds/layout/shortcuts/shortcutMatching';
import {
  LAYOUT_SHORTCUT_IDS as IDS,
  type LayoutShortcutId
} from '../../../../../src/components/beds/layout/shortcuts/shortcutVocabulary';

describe('naming every key of a shortcut', () => {
  it.each<readonly [LayoutShortcutId, readonly string[]]>([
    [IDS.fitToView, ['F', '0']],
    [IDS.duplicateBed, ['D', 'Ctrl + D']],
    [IDS.deleteBed, ['Supr']],
    [IDS.moveFocusedBed, ['Flechas']]
  ])('lists the different keys of %s', (id, labels) => {
    expect(shortcutLabels(id)).toEqual(labels);
  });
});
