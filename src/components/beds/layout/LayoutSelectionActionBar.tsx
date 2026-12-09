import { useId, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import Icon from '../../../shared/components/Icon/Icon';
import type { CropGrowthStatus } from '../../../types/PlantInstance/PlantInstance';
import CropGrowthStatusControl from './CropGrowthStatusControl';
import type { SelectedCropStatus } from './cropGrowthStatusSelection';

import './layoutSelectionActionBar.css';

export interface LayoutSelectionActionBarProps {
  readonly count: number;
  readonly onDuplicate: () => void;
  readonly onDelete: () => void;
  readonly onClear: () => void;
  readonly disabled?: boolean;
  readonly selectedCrops?: readonly SelectedCropStatus[];
  readonly onChangeCropStatus?: (status: CropGrowthStatus) => void;
  readonly onRetire?: () => void;
  readonly canRetire?: boolean;
  readonly onCreateReminder?: () => void;
  readonly reminderBlockedReason?: string;
}

interface ReminderButtonProps {
  readonly descriptionId: string;
  readonly blockedReason?: string;
  readonly disabled: boolean;
  readonly onClick: () => void;
}

function ReminderButton({
  descriptionId,
  blockedReason,
  disabled,
  onClick
}: ReminderButtonProps): JSX.Element {
  const isBlocked = blockedReason !== undefined;
  return (
    <>
      <button
        type="button"
        className="layout-selection-action-bar__button"
        disabled={disabled}
        aria-disabled={isBlocked || undefined}
        aria-describedby={isBlocked ? descriptionId : undefined}
        title={blockedReason}
        onClick={isBlocked ? undefined : onClick}
      >
        <Icon name="calendar_today" decorative />
        <span>{t('bed.layout.create_reminder')}</span>
      </button>
      {isBlocked && (
        <span id={descriptionId} className="sr-only">
          {blockedReason}
        </span>
      )}
    </>
  );
}

export default function LayoutSelectionActionBar({
  count,
  onDuplicate,
  onDelete,
  onClear,
  disabled = false,
  selectedCrops = [],
  onChangeCropStatus,
  onRetire,
  canRetire = false,
  onCreateReminder,
  reminderBlockedReason
}: LayoutSelectionActionBarProps): JSX.Element {
  const deleteDescriptionId = useId();
  const reminderDescriptionId = useId();
  const hasSelection = count > 0;
  const retire = hasSelection && canRetire ? onRetire : undefined;
  const statusTarget =
    hasSelection && selectedCrops.length > 0 && onChangeCropStatus
      ? { crops: selectedCrops, onChange: onChangeCropStatus }
      : null;

  return (
    <div
      className="layout-selection-action-bar"
      role="toolbar"
      aria-label={t('bed.layout.floating_actions_label')}
    >
      {hasSelection ? (
        <span className="layout-selection-action-bar__count">
          {t('bed.placement.group_selected_count', { count: String(count) })}
        </span>
      ) : (
        <span className="layout-selection-action-bar__hint">
          {t('bed.placement.group_selection_hint')}
        </span>
      )}

      {statusTarget && (
        <CropGrowthStatusControl
          crops={statusTarget.crops}
          onChange={statusTarget.onChange}
          disabled={disabled}
        />
      )}

      {hasSelection && (
        <div className="layout-selection-action-bar__actions">
          {onCreateReminder && (
            <ReminderButton
              descriptionId={reminderDescriptionId}
              blockedReason={reminderBlockedReason}
              disabled={disabled}
              onClick={onCreateReminder}
            />
          )}

          {retire && (
            <button
              type="button"
              className="layout-selection-action-bar__button"
              disabled={disabled}
              onClick={retire}
            >
              <Icon name="sheaf_of_rice" decorative />
              <span>{t('bed.layout.retire_selection')}</span>
            </button>
          )}

          <button
            type="button"
            className="layout-selection-action-bar__button"
            disabled={disabled}
            onClick={onDuplicate}
          >
            <Icon name="content_copy" decorative />
            <span>{t('bed.layout.duplicate_selection')}</span>
            <kbd
              className="layout-selection-action-bar__kbd"
              aria-hidden="true"
            >
              {t('bed.layout.key_d')}
            </kbd>
          </button>

          <button
            type="button"
            className="layout-selection-action-bar__button layout-selection-action-bar__button--danger"
            disabled={disabled}
            onClick={onDelete}
            title={t('bed.layout.delete_selection_description')}
            aria-describedby={deleteDescriptionId}
          >
            <Icon name="delete" decorative />
            <span>{t('bed.layout.delete_selection')}</span>
            <kbd
              className="layout-selection-action-bar__kbd"
              aria-hidden="true"
            >
              {t('bed.layout.key_delete')}
            </kbd>
          </button>
          <span id={deleteDescriptionId} className="sr-only">
            {t('bed.layout.delete_selection_description')}
          </span>

          <button
            type="button"
            className="layout-selection-action-bar__button"
            disabled={disabled}
            onClick={onClear}
          >
            <Icon name="close" decorative />
            <span>{t('bed.layout.clear_selection')}</span>
            <kbd
              className="layout-selection-action-bar__kbd"
              aria-hidden="true"
            >
              {t('bed.layout.key_esc')}
            </kbd>
          </button>
        </div>
      )}
    </div>
  );
}
