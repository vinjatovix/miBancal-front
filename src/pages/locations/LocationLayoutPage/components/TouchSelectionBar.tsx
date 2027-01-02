import type { JSX, Ref } from 'react';

import { ariaKeyShortcuts } from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import { plantCountText } from '../../../../components/beds/layout/utils/plantCountText';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import '../../../../i18n/messages/plantLegend';
import '../../../../i18n/messages/touchPlan';
import Icon from '../../../../shared/components/Icon/Icon';
import LockableButton from '../../../../shared/components/LockableButton/LockableButton';
import type { CropDetailsPanel } from '../hooks/cropDetails/useCropDetailsPanel';
import type { WorkspaceActionProps } from '../hooks/layoutWorkspaceActions';
import { TOUCH_SHEETS } from '../hooks/touch/touchSheets';
import type { TouchPlan } from '../hooks/touch/useTouchPlan';
import type { TouchSelection } from '../hooks/touch/useTouchSelection';
import TouchHistoryActions from './TouchHistoryActions';
import TouchPlantRow, { type TouchPlantRowProps } from './TouchPlantRow';

import './touchPlan.css';

export interface TouchSelectionBarProps {
  readonly selection: TouchSelection;
  readonly touch: Pick<TouchPlan, 'surfaces' | 'openerOf' | 'openSheet'>;
  readonly workspaceActions: WorkspaceActionProps;
  readonly pendingCount: number;
  readonly barRef: Ref<HTMLDivElement>;
  readonly plants: TouchPlantRowProps | null;
}

function DetailsButton({
  title,
  details: { countButtonRef, isOpen, isSheet, open, close }
}: {
  readonly title: string;
  readonly details: CropDetailsPanel;
}): JSX.Element {
  return (
    <LockableButton
      ref={countButtonRef}
      className="touch-selection__title touch-selection__title--button"
      aria-expanded={isOpen}
      aria-haspopup={isSheet ? 'dialog' : undefined}
      onClick={isOpen ? close : open}
    >
      {title}{' '}
      <span className="touch-selection__details">
        {t('touchPlan.selection.details')}
      </span>
    </LockableButton>
  );
}

export default function TouchSelectionBar({
  selection,
  touch,
  workspaceActions,
  pendingCount,
  barRef,
  plants
}: TouchSelectionBarProps): JSX.Element {
  const { main, more } = selection.actions;
  const chosen = plants?.rows.find(
    ({ plantId }) => plantId === plants.highlightedPlantId
  );
  const hasMore = more.length > 0 || selection.status !== undefined;
  return (
    <div className="touch-plan-bottom">
      <div
        ref={barRef}
        tabIndex={-1}
        className="touch-plan-bar touch-plan-bar--selection"
        role="toolbar"
        aria-label={t('bed.layout.floating_actions_label')}
      >
        {selection.details ? (
          <DetailsButton title={selection.title} details={selection.details} />
        ) : (
          <span className="touch-selection__title" title={selection.title}>
            {selection.title}
            {chosen && (
              <span className="touch-selection__plant">
                {t('plantLegend.chosen', {
                  name: chosen.name,
                  count: plantCountText(chosen)
                })}
              </span>
            )}
          </span>
        )}
        <div className="touch-selection__tools">
          {touch.surfaces.offersSave && (
            <TouchHistoryActions
              actions={workspaceActions}
              pendingCount={pendingCount}
            />
          )}
          <LockableButton
            className="touch-plan-bar__button"
            disabled={selection.isDisabled}
            onClick={selection.onClear}
            aria-label={selection.clearLabel}
          >
            <Icon name="close" decorative />
          </LockableButton>
        </div>
        {plants && <TouchPlantRow {...plants} />}
        <div className="touch-selection__actions">
          {main.map((action) => (
            <LockableButton
              key={action.key}
              ref={action.buttonRef}
              className="touch-plan-bar__button"
              disabled={selection.isDisabled}
              onClick={action.onSelect}
              aria-label={action.label}
              aria-keyshortcuts={
                action.shortcut && ariaKeyShortcuts(action.shortcut)
              }
            >
              {action.icon}
              {action.shortLabel ?? action.label}
            </LockableButton>
          ))}
          {hasMore && (
            <LockableButton
              ref={touch.openerOf(TOUCH_SHEETS.selectionActions)}
              className="touch-plan-bar__button"
              disabled={selection.isDisabled}
              aria-haspopup="dialog"
              onClick={() => touch.openSheet(TOUCH_SHEETS.selectionActions)}
            >
              {t('touchPlan.selection.more')}
            </LockableButton>
          )}
        </div>
      </div>
    </div>
  );
}
