import '../../../../i18n/messages/layoutShortcuts';

import type { I18nKey } from '../../../../i18n/core/types';
import {
  LAYOUT_SHORTCUT_IDS as IDS,
  SHORTCUT_GROUPS as GROUPS,
  SHORTCUT_SCOPES as SCOPES,
  type LayoutShortcutId,
  type ShortcutGroup,
  type ShortcutScope
} from './shortcutVocabulary';

export interface KeyCombo {
  readonly key: string;
  readonly mod?: boolean;
  readonly shift?: boolean;
  readonly ignoresModifiers?: boolean;
}

export interface LayoutShortcut {
  readonly id: LayoutShortcutId;
  readonly combos: readonly KeyCombo[];
  readonly scopes: readonly ShortcutScope[];
  readonly labelKey: I18nKey;
  readonly group: ShortcutGroup;
  readonly firesOnce?: boolean;
}

export interface ReservedKey {
  readonly combo: KeyCombo;
  readonly scope: ShortcutScope;
}

type ActionLabel = I18nKey extends infer Key
  ? Key extends `layout_shortcuts.actions.${infer Name}`
    ? Name
    : never
  : never;

const DELETE_COMBOS = [{ key: 'Delete' }, { key: 'Backspace' }];
const DUPLICATE_WITH_MOD: KeyCombo = { key: 'd', mod: true };
const DUPLICATE_COMBOS = [{ key: 'd' }, DUPLICATE_WITH_MOD];
const ARROW_COMBOS = [
  { key: 'ArrowUp' },
  { key: 'ArrowDown' },
  { key: 'ArrowLeft' },
  { key: 'ArrowRight' }
];

function define(
  id: LayoutShortcutId,
  label: ActionLabel,
  group: ShortcutGroup,
  combos: string | readonly KeyCombo[],
  ...scopes: readonly ShortcutScope[]
): LayoutShortcut {
  return {
    id,
    combos: typeof combos === 'string' ? [{ key: combos }] : combos,
    scopes,
    labelKey: `layout_shortcuts.actions.${label}`,
    group
  };
}

function firingOnce(shortcut: LayoutShortcut): LayoutShortcut {
  return { ...shortcut, firesOnce: true };
}

export const LAYOUT_SHORTCUTS: readonly LayoutShortcut[] = [
  define(IDS.readMode, 'read_mode', GROUPS.plan, '1', SCOPES.modes),
  define(IDS.positionMode, 'position_mode', GROUPS.plan, '2', SCOPES.modes),
  define(IDS.plantsMode, 'plants_mode', GROUPS.plan, '3', SCOPES.modes),
  define(IDS.zoomIn, 'zoom_in', GROUPS.plan, '+', SCOPES.viewport),
  define(IDS.zoomOut, 'zoom_out', GROUPS.plan, '-', SCOPES.viewport),
  define(
    IDS.fitToView,
    'fit',
    GROUPS.plan,
    [{ key: 'f', shift: false }, { key: '0' }],
    SCOPES.viewport
  ),
  firingOnce(define(IDS.layers, 'layers', GROUPS.plan, 'l', SCOPES.panels)),
  firingOnce(
    define(
      IDS.fullscreen,
      'fullscreen',
      GROUPS.plan,
      [{ key: 'f', shift: true }],
      SCOPES.panels
    )
  ),
  firingOnce(define(IDS.addElement, 'add', GROUPS.plan, 'a', SCOPES.addMenu)),
  firingOnce(
    define(IDS.exportPdf, 'export_pdf', GROUPS.plan, 'x', SCOPES.panels)
  ),
  define(IDS.save, 'save', GROUPS.plan, [{ key: 's', mod: true }], SCOPES.save),
  define(
    IDS.undo,
    'undo',
    GROUPS.plan,
    [{ key: 'z', mod: true, shift: false }],
    SCOPES.history
  ),
  define(
    IDS.redo,
    'redo',
    GROUPS.plan,
    [{ key: 'z', mod: true, shift: true }],
    SCOPES.history
  ),
  define(IDS.escape, 'escape', GROUPS.plan, 'Escape', SCOPES.escape),
  define(IDS.readAnomalies, 'anomalies', GROUPS.read, 'p', SCOPES.readBed),
  firingOnce(
    define(IDS.gridSnap, 'grid_snap', GROUPS.position, 'g', SCOPES.snaps)
  ),
  firingOnce(
    define(
      IDS.neighborSnap,
      'neighbor_snap',
      GROUPS.position,
      'h',
      SCOPES.snaps
    )
  ),
  define(IDS.rotateBed, 'rotate', GROUPS.positionBed, 'r', SCOPES.positionBed),
  define(
    IDS.unplaceBed,
    'unplace_bed',
    GROUPS.positionBed,
    'u',
    SCOPES.positionBed
  ),
  define(IDS.editBed, 'edit', GROUPS.positionBed, 'e', SCOPES.positionBed),
  define(
    IDS.duplicateBed,
    'duplicate_bed',
    GROUPS.positionBed,
    DUPLICATE_COMBOS,
    SCOPES.positionBed
  ),
  define(
    IDS.bedAnomalies,
    'anomalies',
    GROUPS.positionBed,
    'p',
    SCOPES.positionBed
  ),
  define(
    IDS.deleteBed,
    'delete',
    GROUPS.positionBed,
    DELETE_COMBOS,
    SCOPES.positionBed
  ),
  define(
    IDS.editGreenhouse,
    'edit',
    GROUPS.positionGreenhouse,
    'e',
    SCOPES.positionGreenhouse
  ),
  define(
    IDS.rotateGreenhouse,
    'turn_greenhouse',
    GROUPS.positionGreenhouse,
    'r',
    SCOPES.positionGreenhouse
  ),
  define(
    IDS.unplaceGreenhouse,
    'unplace_greenhouse',
    GROUPS.positionGreenhouse,
    'u',
    SCOPES.positionGreenhouse
  ),
  define(
    IDS.deleteGreenhouse,
    'delete_greenhouse',
    GROUPS.positionGreenhouse,
    DELETE_COMBOS,
    SCOPES.positionGreenhouse
  ),
  define(
    IDS.moveFocusedBed,
    'move_focused_bed',
    GROUPS.positionFocus,
    ARROW_COMBOS,
    SCOPES.focusedBed
  ),
  define(
    IDS.turnBack,
    'turn_back',
    GROUPS.positionFocus,
    [{ key: '[', ignoresModifiers: true }],
    SCOPES.focusedBed,
    SCOPES.focusedGreenhouse
  ),
  define(
    IDS.turnForward,
    'turn_forward',
    GROUPS.positionFocus,
    [{ key: ']', ignoresModifiers: true }],
    SCOPES.focusedBed,
    SCOPES.focusedGreenhouse
  ),
  define(
    IDS.rotateFocusedGreenhouse,
    'turn_focused_greenhouse',
    GROUPS.positionFocus,
    'r',
    SCOPES.focusedGreenhouse
  ),
  define(IDS.selectTool, 'select_tool', GROUPS.plants, 'v', SCOPES.tools),
  define(IDS.brushTool, 'brush_tool', GROUPS.plants, 'b', SCOPES.tools),
  define(
    IDS.createReminder,
    'create_reminder',
    GROUPS.select,
    'c',
    SCOPES.selectedCrops
  ),
  define(
    IDS.transplantCrops,
    'transplant',
    GROUPS.select,
    't',
    SCOPES.selectedCrops
  ),
  define(IDS.retireCrops, 'retire', GROUPS.select, 'r', SCOPES.selectedCrops),
  define(
    IDS.duplicateCrops,
    'duplicate_crops',
    GROUPS.select,
    DUPLICATE_COMBOS,
    SCOPES.selectedCrops
  ),
  define(
    IDS.deleteCrops,
    'delete',
    GROUPS.select,
    DELETE_COMBOS,
    SCOPES.selectedCrops
  ),
  define(
    IDS.individualBrush,
    'individual_brush',
    GROUPS.select,
    'p',
    SCOPES.select
  ),
  define(
    IDS.individualPattern,
    'individual_pattern',
    GROUPS.brush,
    'p',
    SCOPES.brushPatterns
  ),
  define(
    IDS.singleRowPattern,
    'single_row_pattern',
    GROUPS.brush,
    'h',
    SCOPES.brushPatterns
  ),
  define(
    IDS.doubleRowPattern,
    'double_row_pattern',
    GROUPS.brush,
    'd',
    SCOPES.brushPatterns
  ),
  define(
    IDS.staggeredPattern,
    'staggered_pattern',
    GROUPS.brush,
    't',
    SCOPES.brushPatterns
  )
];

export const RESERVED_KEYS: readonly ReservedKey[] = [
  { combo: DUPLICATE_WITH_MOD, scope: SCOPES.brushCrops }
];
