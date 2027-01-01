import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import { isApplePlatform } from '../../../../shared/utils/applePlatform';
import {
  LAYOUT_SHORTCUTS,
  RESERVED_KEYS,
  type KeyCombo,
  type LayoutShortcut
} from './layoutShortcuts';
import {
  SHORTCUT_GROUPS,
  type LayoutShortcutId,
  type ShortcutGroup,
  type ShortcutScope
} from './shortcutVocabulary';

export type KeyPress = Pick<
  KeyboardEvent,
  'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'
>;

export interface ShortcutSection {
  readonly group: ShortcutGroup;
  readonly labelKey: I18nKey;
  readonly shortcuts: readonly LayoutShortcut[];
}

const KEY_LABELS: Readonly<Record<string, I18nKey>> = {
  '-': 'layout_shortcuts.keys.minus',
  Delete: 'layout_shortcuts.keys.delete',
  Escape: 'layout_shortcuts.keys.escape',
  ArrowUp: 'layout_shortcuts.keys.arrows',
  ArrowDown: 'layout_shortcuts.keys.arrows',
  ArrowLeft: 'layout_shortcuts.keys.arrows',
  ArrowRight: 'layout_shortcuts.keys.arrows'
};

interface SystemKeys {
  readonly modKey: I18nKey;
  readonly separator: string;
}

const APPLE_KEYS: SystemKeys = {
  modKey: 'layout_shortcuts.keys.command',
  separator: ' '
};

const DEFAULT_KEYS: SystemKeys = {
  modKey: 'layout_shortcuts.keys.mod',
  separator: ' + '
};

const ANNOUNCED_KEYS: Readonly<Record<string, string>> = { '+': 'Plus' };

const DELETE_SYNONYM = 'Backspace';

function hasModifiersOf(event: KeyPress, combo: KeyCombo): boolean {
  if (combo.ignoresModifiers) return true;
  const isModPressed = event.ctrlKey || event.metaKey;
  return !event.altKey && isModPressed === (combo.mod ?? false);
}

function matchesCombo(event: KeyPress, combo: KeyCombo): boolean {
  return (
    event.key.toLowerCase() === combo.key.toLowerCase() &&
    hasModifiersOf(event, combo) &&
    (combo.shift === undefined || combo.shift === event.shiftKey)
  );
}

function matchesAnyCombo(event: KeyPress, shortcut: LayoutShortcut): boolean {
  return shortcut.combos.some((combo) => matchesCombo(event, combo));
}

function combosOf(id: LayoutShortcutId): readonly KeyCombo[] {
  return LAYOUT_SHORTCUTS.find((shortcut) => shortcut.id === id)?.combos ?? [];
}

export function matchesShortcut(
  event: KeyPress,
  id: LayoutShortcutId
): boolean {
  return combosOf(id).some((combo) => matchesCombo(event, combo));
}

export function resolveShortcut(
  event: KeyPress,
  scopes: readonly ShortcutScope[]
): LayoutShortcut | null {
  return (
    LAYOUT_SHORTCUTS.find(
      (shortcut) =>
        shortcut.scopes.some((scope) => scopes.includes(scope)) &&
        matchesAnyCombo(event, shortcut)
    ) ?? null
  );
}

export function isReservedKey(
  event: KeyPress,
  scopes: readonly ShortcutScope[]
): boolean {
  return RESERVED_KEYS.some(
    ({ combo, scope }) => scopes.includes(scope) && matchesCombo(event, combo)
  );
}

function keyLabel(key: string): string {
  const labelKey = KEY_LABELS[key];
  return labelKey ? t(labelKey) : key.toUpperCase();
}

function comboLabel({ key, mod, shift }: KeyCombo): string {
  const system = isApplePlatform() ? APPLE_KEYS : DEFAULT_KEYS;
  return [
    ...(mod ? [t(system.modKey)] : []),
    ...(shift ? [t('layout_shortcuts.keys.shift')] : []),
    keyLabel(key)
  ].join(system.separator);
}

function presentedCombos(id: LayoutShortcutId): readonly KeyCombo[] {
  return combosOf(id).filter(({ key }) => key !== DELETE_SYNONYM);
}

export function shortcutLabels(id: LayoutShortcutId): readonly string[] {
  return [...new Set(presentedCombos(id).map(comboLabel))];
}

export function shortcutLabel(id: LayoutShortcutId): string {
  return shortcutLabels(id)[0] ?? '';
}

function announcedKey(key: string): string {
  return ANNOUNCED_KEYS[key] ?? (key.length === 1 ? key.toUpperCase() : key);
}

function announcedCombos({ key, mod, shift }: KeyCombo): readonly string[] {
  const name = announcedKey(key);
  const suffix = shift ? `Shift+${name}` : name;
  return mod ? [`Control+${suffix}`, `Meta+${suffix}`] : [suffix];
}

export function ariaKeyShortcuts(id: LayoutShortcutId): string {
  return presentedCombos(id).flatMap(announcedCombos).join(' ');
}

export function shortcutsByGroup(): readonly ShortcutSection[] {
  return Object.values(SHORTCUT_GROUPS).map((group) => ({
    group,
    labelKey: `layout_shortcuts.groups.${group}`,
    shortcuts: LAYOUT_SHORTCUTS.filter(
      ({ group: ownGroup }) => ownGroup === group
    )
  }));
}
