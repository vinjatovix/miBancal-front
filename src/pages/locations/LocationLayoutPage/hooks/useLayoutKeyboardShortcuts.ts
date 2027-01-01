import { useEffect, useLayoutEffect, useRef } from 'react';

import { ignoresDeletion } from '../../../../components/beds/layout/CropDetailsCard/cardDeletionGuard';
import type { LayoutShortcut } from '../../../../components/beds/layout/shortcuts/layoutShortcuts';
import {
  isReservedKey,
  matchesShortcut,
  resolveShortcut
} from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import {
  LAYOUT_SHORTCUT_IDS as IDS,
  SHORTCUT_SCOPES,
  type LayoutShortcutId,
  type ShortcutScope
} from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../components/beds/layout/utils/layoutTypes';
import { isEditableElement } from '../../../../shared/utils/isEditableElement';
import { isRepeatedEscape } from '../../../../shared/utils/isRepeatedEscape';
import { isModalDialogOpen } from '../../../../shared/utils/modalDialog';
import {
  PLANTING_TOOLS,
  type PlantingToolMode
} from '../../../../types/PlantInstance/brushSelectionTypes';
import { GENERAL_SCOPES, TRANSPLANT_PLACING_SCOPES } from './shortcutScopes';
import type { LayoutCommand } from './layoutCommandGroups';

type ShortcutCommands = Readonly<
  Partial<Record<LayoutShortcutId, LayoutCommand>>
>;

export interface UseLayoutKeyboardShortcutsConfig {
  readonly mode: LayoutMode;
  readonly setMode: (m: LayoutMode) => void;
  readonly setTool?: (t: PlantingToolMode) => void;
  readonly onSelectIndividualBrush?: () => void;
  readonly onRotateSelected?: () => void;
  readonly onUnplaceSelected?: () => void;
  readonly onDeleteSelected?: () => void;
  readonly onDuplicateSelected?: () => void;
  readonly onClearSelection?: () => void;
  readonly onFitToView?: () => void;
  readonly onSave?: () => void;
  readonly canSave?: boolean;
  readonly isTransplantPlacing?: boolean;
  readonly onTransplantEscape?: () => void;
  readonly isPlanVisible?: boolean;
  readonly scopes?: readonly ShortcutScope[];
  readonly commands?: ShortcutCommands;
}

const MODE_SCOPES: Readonly<Record<LayoutMode, readonly ShortcutScope[]>> = {
  [LAYOUT_MODES.read]: GENERAL_SCOPES,
  [LAYOUT_MODES.position]: [...GENERAL_SCOPES, SHORTCUT_SCOPES.positionBed],
  [LAYOUT_MODES.plants]: [
    ...GENERAL_SCOPES,
    SHORTCUT_SCOPES.tools,
    SHORTCUT_SCOPES.select,
    SHORTCUT_SCOPES.selectedCrops
  ]
};

function isIgnoredRepeat(
  event: KeyboardEvent,
  { firesOnce = false }: LayoutShortcut
): boolean {
  return isRepeatedEscape(event) || (firesOnce && event.repeat);
}

function isSaveKey(event: KeyboardEvent): boolean {
  return matchesShortcut(event, IDS.save);
}

function isIgnored(event: KeyboardEvent): boolean {
  if (isEditableElement(event.target)) return !isSaveKey(event);
  return (
    ignoresDeletion(event.target) && matchesShortcut(event, IDS.deleteCrops)
  );
}

function scopesOf({
  scopes,
  mode,
  isTransplantPlacing
}: UseLayoutKeyboardShortcutsConfig): readonly ShortcutScope[] {
  if (scopes) return scopes;
  return isTransplantPlacing ? TRANSPLANT_PLACING_SCOPES : MODE_SCOPES[mode];
}

function command(run: (() => void) | undefined): LayoutCommand {
  return { run: () => run?.(), isBlocked: false };
}

function commandsOf(
  config: UseLayoutKeyboardShortcutsConfig
): ShortcutCommands {
  if (config.commands) return config.commands;
  const { setMode, setTool, canSave = false } = config;
  return {
    [IDS.readMode]: command(() => setMode(LAYOUT_MODES.read)),
    [IDS.positionMode]: command(() => setMode(LAYOUT_MODES.position)),
    [IDS.plantsMode]: command(() => setMode(LAYOUT_MODES.plants)),
    [IDS.fitToView]: command(config.onFitToView),
    [IDS.save]: { ...command(config.onSave), isBlocked: !canSave },
    [IDS.escape]: command(
      config.isTransplantPlacing
        ? config.onTransplantEscape
        : config.onClearSelection
    ),
    [IDS.rotateBed]: command(config.onRotateSelected),
    [IDS.unplaceBed]: command(config.onUnplaceSelected),
    [IDS.deleteBed]: command(config.onDeleteSelected),
    [IDS.selectTool]: command(() => setTool?.(PLANTING_TOOLS.select)),
    [IDS.brushTool]: command(() => setTool?.(PLANTING_TOOLS.brush)),
    [IDS.individualBrush]: command(config.onSelectIndividualBrush),
    [IDS.duplicateCrops]: command(config.onDuplicateSelected),
    [IDS.deleteCrops]: command(config.onDeleteSelected)
  };
}

export function useLayoutKeyboardShortcuts(
  config: UseLayoutKeyboardShortcutsConfig
): void {
  const configRef = useRef(config);
  const isBehindDialogRef = useRef(false);

  useLayoutEffect(() => {
    configRef.current = config;
  });

  useEffect(() => {
    const handleCapture = (event: KeyboardEvent): void => {
      isBehindDialogRef.current = isModalDialogOpen();
      if (configRef.current.isPlanVisible && isSaveKey(event)) {
        event.preventDefault();
      }
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (isBehindDialogRef.current) return;
      if (isIgnored(event)) return;
      const scopes = scopesOf(configRef.current);
      if (isReservedKey(event, scopes)) event.preventDefault();
      const shortcut = resolveShortcut(event, scopes);
      if (!shortcut) return;
      const active = commandsOf(configRef.current)[shortcut.id];
      if (!active) return;
      event.preventDefault();
      if (!active.isBlocked && !isIgnoredRepeat(event, shortcut)) active.run();
    };

    window.addEventListener('keydown', handleCapture, { capture: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleCapture, { capture: true });
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
}
