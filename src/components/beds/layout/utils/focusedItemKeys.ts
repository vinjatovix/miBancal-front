import { matchesShortcut, type KeyPress } from '../shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from '../shortcuts/shortcutVocabulary';

const ARROW_DIRECTIONS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0]
};

export function focusedMoveDirection(
  event: KeyPress
): readonly [number, number] | null {
  if (!matchesShortcut(event, LAYOUT_SHORTCUT_IDS.moveFocusedBed)) return null;
  return ARROW_DIRECTIONS[event.key] ?? null;
}

export function focusedTurnDirection(event: KeyPress): number {
  if (matchesShortcut(event, LAYOUT_SHORTCUT_IDS.turnBack)) return -1;
  return matchesShortcut(event, LAYOUT_SHORTCUT_IDS.turnForward) ? 1 : 0;
}
