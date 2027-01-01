import type { JSX, Ref } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/touchPlan';
import Icon from '../../../../shared/components/Icon/Icon';
import LockableButton from '../../../../shared/components/LockableButton/LockableButton';
import type { WorkspaceActionProps } from '../hooks/layoutWorkspaceActions';
import { TOUCH_SHEETS, type TouchSheet } from '../hooks/touch/touchSheets';
import type { TouchPlan } from '../hooks/touch/useTouchPlan';
import TouchHistoryActions from './TouchHistoryActions';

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
  readonly barRef: Ref<HTMLDivElement>;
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
  activePlant,
  barRef
}: TouchBottomBarProps): JSX.Element {
  const { surfaces } = touch;
  return (
    <div className="touch-plan-bottom">
      {activePlant && <ActivePlantChip {...activePlant} />}
      <div
        ref={barRef}
        tabIndex={-1}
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
          <TouchHistoryActions actions={actions} pendingCount={pendingCount} />
        )}
      </div>
    </div>
  );
}
