import type { JSX } from 'react';

import { t } from '../../../i18n/core/t';
import LockableActionButton from '../../../shared/components/LockableButton/LockableActionButton';
import ShortcutKey from './shortcuts/ShortcutKey';
import { ariaKeyShortcuts } from './shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from './shortcuts/shortcutVocabulary';

import './layoutControls.css';

export interface LayoutSaveBarProps {
  readonly dirty: boolean;
  readonly saving: boolean;
  readonly isSaveBlocked?: boolean;
  readonly onSave: () => void;
  readonly onDiscard: () => void;
  readonly canUndo?: boolean;
  readonly onUndo?: () => void;
}

export default function LayoutSaveBar({
  dirty,
  saving,
  isSaveBlocked = false,
  onSave,
  onDiscard,
  canUndo = false,
  onUndo
}: LayoutSaveBarProps): JSX.Element {
  return (
    <div className="layout-save-bar">
      {onUndo && (
        <LockableActionButton
          variant="secondary"
          onClick={onUndo}
          disabled={!canUndo || saving}
          title={t('location.layout.touch.undo_hint')}
        >
          {t('location.layout.touch.undo')}
        </LockableActionButton>
      )}
      <LockableActionButton
        variant="secondary"
        onClick={onDiscard}
        disabled={!dirty || saving}
      >
        {t('bed.layout.discard_short')}
      </LockableActionButton>
      <LockableActionButton
        variant="primary"
        icon="save"
        onClick={onSave}
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.save)}
        disabled={!dirty || saving}
        isBlocked={isSaveBlocked}
      >
        {saving ? t('bed.layout.saving') : t('bed.layout.save_short')}
        <ShortcutKey id={LAYOUT_SHORTCUT_IDS.save} />
      </LockableActionButton>
    </div>
  );
}
