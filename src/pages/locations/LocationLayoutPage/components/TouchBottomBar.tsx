import type { JSX } from 'react';

import LayoutGlyph from '../../../../components/beds/layout/LayoutGlyph';
import { ariaKeyShortcuts } from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/touchPlan';
import Icon from '../../../../shared/components/Icon/Icon';
import LockableActionButton from '../../../../shared/components/LockableButton/LockableActionButton';
import LockableButton from '../../../../shared/components/LockableButton/LockableButton';
import type { WorkspaceActionProps } from '../hooks/layoutWorkspaceActions';
import { TOUCH_SHEETS, type TouchSheet } from '../hooks/touch/touchSheets';
import type { TouchPlan } from '../hooks/touch/useTouchPlan';

import './touchPlan.css';

export interface ActivePlant {
  readonly name: string;
  readonly isLocked: boolean;
  readonly onCancel: () => void;
}

export interface TouchBottomBarProps {
  readonly touch: Pick<TouchPlan, 'surfaces' | 'openerOf' | 'openSheet'>;
  readonly actions: WorkspaceActionProps;
  readonly pendingCount: number;
  readonly activePlant: ActivePlant | null;
}

interface SheetButtonProps {
  readonly sheet: TouchSheet;
  readonly label: string;
  readonly count?: number;
  readonly touch: TouchBottomBarProps['touch'];
}

function SheetButton({
  sheet,
  label,
  count,
  touch
}: SheetButtonProps): JSX.Element {
  return (
    <LockableButton
      ref={touch.openerOf(sheet)}
      className="touch-plan-bar__button"
      aria-haspopup="dialog"
      onClick={() => touch.openSheet(sheet)}
    >
      {label}
      {count !== undefined && (
        <>
          {' '}
          <span className="touch-plan-bar__count">{count}</span>
        </>
      )}
    </LockableButton>
  );
}

function saveLabel(isSaving: boolean, pendingCount: number): string {
  if (isSaving) return t('bed.layout.saving');
  return pendingCount === 0
    ? t('touchPlan.bar.save')
    : t('touchPlan.bar.save_count', { count: String(pendingCount) });
}

function ActivePlantChip({
  name,
  isLocked,
  onCancel
}: ActivePlant): JSX.Element {
  return (
    <span className="touch-active-plant">
      <span className="touch-active-plant__name">
        {t('bed.placement.placing_active_short', { name })}
      </span>
      <LockableButton
        className="touch-active-plant__cancel"
        disabled={isLocked}
        onClick={onCancel}
        aria-label={t('bed.placement.placing_cancel')}
      >
        <Icon name="close" decorative />
      </LockableButton>
    </span>
  );
}

export default function TouchBottomBar({
  touch,
  actions,
  pendingCount,
  activePlant
}: TouchBottomBarProps): JSX.Element {
  const { surfaces } = touch;
  return (
    <div className="touch-plan-bottom">
      {activePlant && <ActivePlantChip {...activePlant} />}
      <div
        className="touch-plan-bar"
        role="toolbar"
        aria-label={t('touchPlan.bar.label')}
      >
        {surfaces.offersCatalog && (
          <SheetButton
            sheet={TOUCH_SHEETS.catalog}
            label={t('touchPlan.bar.catalog')}
            touch={touch}
          />
        )}
        {surfaces.unplacedCropCount > 0 && (
          <SheetButton
            sheet={TOUCH_SHEETS.unplacedCrops}
            label={t('touchPlan.bar.unplaced_crops')}
            count={surfaces.unplacedCropCount}
            touch={touch}
          />
        )}
        {surfaces.unplacedItemCount > 0 && (
          <SheetButton
            sheet={TOUCH_SHEETS.unplacedItems}
            label={t('touchPlan.bar.unplaced_items')}
            count={surfaces.unplacedItemCount}
            touch={touch}
          />
        )}
        {surfaces.offersSave && (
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
        )}
      </div>
    </div>
  );
}
