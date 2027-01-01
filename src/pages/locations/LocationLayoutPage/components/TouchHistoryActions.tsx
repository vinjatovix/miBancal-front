import type { JSX } from 'react';

import LayoutGlyph from '../../../../components/beds/layout/LayoutGlyph';
import { ariaKeyShortcuts } from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/touchPlan';
import LockableActionButton from '../../../../shared/components/LockableButton/LockableActionButton';
import LockableButton from '../../../../shared/components/LockableButton/LockableButton';
import type { WorkspaceActionProps } from '../hooks/layoutWorkspaceActions';

export interface TouchHistoryActionsProps {
  readonly actions: WorkspaceActionProps;
  readonly pendingCount: number;
}

function saveLabel(isSaving: boolean, pendingCount: number): string {
  if (isSaving) return t('bed.layout.saving');
  return pendingCount === 0
    ? t('touchPlan.bar.save')
    : t('touchPlan.bar.save_count', { count: String(pendingCount) });
}

export default function TouchHistoryActions({
  actions,
  pendingCount
}: TouchHistoryActionsProps): JSX.Element {
  return (
    <>
      <LockableButton
        className="touch-plan-bar__button"
        aria-label={t('location.layout.touch.undo')}
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.undo)}
        disabled={!actions.canUndo}
        onClick={actions.onUndo}
      >
        <LayoutGlyph name="undo" />
      </LockableButton>
      <LockableActionButton
        variant="primary"
        size="sm"
        onClick={actions.onSave}
        disabled={actions.saving}
        isBlocked={actions.isSaveBlocked}
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.save)}
      >
        {saveLabel(actions.saving, pendingCount)}
      </LockableActionButton>
    </>
  );
}
