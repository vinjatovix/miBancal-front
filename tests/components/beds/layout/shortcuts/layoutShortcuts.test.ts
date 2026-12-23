import { describe, expect, it } from 'vitest';

import {
  LAYOUT_SHORTCUTS,
  type KeyCombo
} from '../../../../../src/components/beds/layout/shortcuts/layoutShortcuts';
import {
  LAYOUT_SHORTCUT_IDS as IDS,
  SHORTCUT_GROUPS as GROUPS,
  SHORTCUT_SCOPES as SCOPES,
  type LayoutShortcutId,
  type ShortcutGroup,
  type ShortcutScope
} from '../../../../../src/components/beds/layout/shortcuts/shortcutVocabulary';

const DELETE: readonly KeyCombo[] = [{ key: 'Delete' }, { key: 'Backspace' }];
const DUPLICATE: readonly KeyCombo[] = [{ key: 'd' }, { key: 'd', mod: true }];

type Row = readonly [
  LayoutShortcutId,
  ShortcutGroup,
  readonly ShortcutScope[],
  readonly KeyCombo[]
];

const ROWS: readonly Row[] = [
  [IDS.readMode, GROUPS.plan, [SCOPES.modes], [{ key: '1' }]],
  [IDS.positionMode, GROUPS.plan, [SCOPES.modes], [{ key: '2' }]],
  [IDS.plantsMode, GROUPS.plan, [SCOPES.modes], [{ key: '3' }]],
  [IDS.fitToView, GROUPS.plan, [SCOPES.fit], [{ key: 'f' }, { key: '0' }]],
  [IDS.save, GROUPS.plan, [SCOPES.save], [{ key: 's', mod: true }]],
  [
    IDS.undo,
    GROUPS.plan,
    [SCOPES.history],
    [{ key: 'z', mod: true, shift: false }]
  ],
  [
    IDS.redo,
    GROUPS.plan,
    [SCOPES.history],
    [{ key: 'z', mod: true, shift: true }]
  ],
  [IDS.readAnomalies, GROUPS.read, [SCOPES.readBed], [{ key: 'p' }]],
  [IDS.rotateBed, GROUPS.positionBed, [SCOPES.positionBed], [{ key: 'r' }]],
  [IDS.unplaceBed, GROUPS.positionBed, [SCOPES.positionBed], [{ key: 'u' }]],
  [IDS.editBed, GROUPS.positionBed, [SCOPES.positionBed], [{ key: 'e' }]],
  [IDS.duplicateBed, GROUPS.positionBed, [SCOPES.positionBed], DUPLICATE],
  [IDS.bedAnomalies, GROUPS.positionBed, [SCOPES.positionBed], [{ key: 'p' }]],
  [IDS.deleteBed, GROUPS.positionBed, [SCOPES.positionBed], DELETE],
  [
    IDS.editGreenhouse,
    GROUPS.positionGreenhouse,
    [SCOPES.positionGreenhouse],
    [{ key: 'e' }]
  ],
  [
    IDS.rotateGreenhouse,
    GROUPS.positionGreenhouse,
    [SCOPES.positionGreenhouse],
    [{ key: 'r' }]
  ],
  [
    IDS.unplaceGreenhouse,
    GROUPS.positionGreenhouse,
    [SCOPES.positionGreenhouse],
    [{ key: 'u' }]
  ],
  [
    IDS.deleteGreenhouse,
    GROUPS.positionGreenhouse,
    [SCOPES.positionGreenhouse],
    DELETE
  ],
  [
    IDS.moveFocusedBed,
    GROUPS.positionFocus,
    [SCOPES.focusedBed],
    [
      { key: 'ArrowUp' },
      { key: 'ArrowDown' },
      { key: 'ArrowLeft' },
      { key: 'ArrowRight' }
    ]
  ],
  [
    IDS.turnBack,
    GROUPS.positionFocus,
    [SCOPES.focusedBed, SCOPES.focusedGreenhouse],
    [{ key: '[', ignoresModifiers: true }]
  ],
  [
    IDS.turnForward,
    GROUPS.positionFocus,
    [SCOPES.focusedBed, SCOPES.focusedGreenhouse],
    [{ key: ']', ignoresModifiers: true }]
  ],
  [
    IDS.rotateFocusedGreenhouse,
    GROUPS.positionFocus,
    [SCOPES.focusedGreenhouse],
    [{ key: 'r' }]
  ],
  [IDS.selectTool, GROUPS.plants, [SCOPES.tools], [{ key: 'v' }]],
  [IDS.brushTool, GROUPS.plants, [SCOPES.tools], [{ key: 'b' }]],
  [IDS.createReminder, GROUPS.select, [SCOPES.selectedCrops], [{ key: 'c' }]],
  [IDS.transplantCrops, GROUPS.select, [SCOPES.selectedCrops], [{ key: 't' }]],
  [IDS.retireCrops, GROUPS.select, [SCOPES.selectedCrops], [{ key: 'r' }]],
  [IDS.duplicateCrops, GROUPS.select, [SCOPES.selectedCrops], DUPLICATE],
  [
    IDS.deleteCrops,
    GROUPS.select,
    [SCOPES.selectedCrops, SCOPES.brushCrops],
    DELETE
  ],
  [IDS.individualBrush, GROUPS.select, [SCOPES.select], [{ key: 'p' }]],
  [IDS.individualPattern, GROUPS.brush, [SCOPES.brushPatterns], [{ key: 'p' }]],
  [IDS.singleRowPattern, GROUPS.brush, [SCOPES.brushPatterns], [{ key: 'h' }]],
  [IDS.doubleRowPattern, GROUPS.brush, [SCOPES.brushPatterns], [{ key: 'd' }]],
  [IDS.staggeredPattern, GROUPS.brush, [SCOPES.brushPatterns], [{ key: 't' }]],
  [
    IDS.duplicateBrushCrops,
    GROUPS.brush,
    [SCOPES.brushCrops],
    [{ key: 'd', mod: true }]
  ],
  [IDS.escape, GROUPS.plan, [SCOPES.escape], [{ key: 'Escape' }]]
];

function shortcutOf(id: LayoutShortcutId) {
  return LAYOUT_SHORTCUTS.find((shortcut) => shortcut.id === id);
}

describe('layout shortcuts table', () => {
  it.each(ROWS)('defines %s in the %s group', (id, group, scopes, combos) => {
    const shortcut = shortcutOf(id);

    expect(shortcut?.group).toBe(group);
    expect(shortcut?.scopes).toEqual(scopes);
    expect(shortcut?.combos).toStrictEqual(combos);
  });

  it('defines nothing else and never repeats an id', () => {
    const ids = LAYOUT_SHORTCUTS.map((shortcut) => shortcut.id);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(ids)).toEqual(new Set(ROWS.map(([id]) => id)));
  });

  it('ignores the modifiers only on the brackets', () => {
    const keys = LAYOUT_SHORTCUTS.flatMap((shortcut) => shortcut.combos)
      .filter((combo) => combo.ignoresModifiers)
      .map((combo) => combo.key);

    expect(keys).toEqual(['[', ']']);
  });
});
