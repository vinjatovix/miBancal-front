import { useId, type JSX, type Ref } from 'react';

import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/transplant';
import Icon from '../../../shared/components/Icon/Icon';
import LockableActionButton from '../../../shared/components/LockableButton/LockableActionButton';
import LockableButton from '../../../shared/components/LockableButton/LockableButton';
import type { CropGrowthStatus } from '../../../types/PlantInstance/PlantInstance';
import { selectedCropCountText } from '../visualizer/utils/selectedCropCountText';
import BlockableActionButton from './BlockableActionButton';
import { cropCountText } from './CropDetailsCard/cropCountText';
import CropGrowthStatusControl from './CropGrowthStatusControl';
import type { SelectedCropStatus } from './cropGrowthStatusSelection';
import ShortcutKey from './shortcuts/ShortcutKey';
import { ariaKeyShortcuts } from './shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from './shortcuts/shortcutVocabulary';

import './layoutSelectionActionBar.css';

export interface LayoutSelectionActionBarProps {
  readonly count: number;
  readonly onDuplicate: () => void;
  readonly duplicateBlockedReason?: string;
  readonly onDelete: () => void;
  readonly onClear: () => void;
  readonly disabled?: boolean;
  readonly selectedCrops?: readonly SelectedCropStatus[];
  readonly onChangeCropStatus?: (status: CropGrowthStatus) => void;
  readonly onRetire?: () => void;
  readonly canRetire?: boolean;
  readonly onCreateReminder?: () => void;
  readonly reminderBlockedReason?: string;
  readonly onTransplant?: () => void;
  readonly transplantBlockedReason?: string;
  readonly transplantButtonRef?: Ref<HTMLButtonElement>;
  readonly barRef?: Ref<HTMLDivElement>;
  readonly detailsToggle?: DetailsToggle;
  readonly countButtonRef?: Ref<HTMLButtonElement>;
}

interface DetailsToggle {
  readonly isExpanded: boolean;
  readonly opensDialog: boolean;
  readonly onToggle: () => void;
}

function SelectionCount({
  count,
  detailsToggle,
  countButtonRef
}: Pick<
  LayoutSelectionActionBarProps,
  'count' | 'detailsToggle' | 'countButtonRef'
>): JSX.Element {
  if (!detailsToggle) {
    return (
      <span className="layout-selection-action-bar__count">
        {selectedCropCountText(count)}
      </span>
    );
  }
  return (
    <LockableActionButton
      ref={countButtonRef}
      size="sm"
      className="layout-selection-action-bar__details"
      aria-expanded={detailsToggle.isExpanded}
      aria-haspopup={detailsToggle.opensDialog ? 'dialog' : undefined}
      onClick={detailsToggle.onToggle}
    >
      {cropCountText(count)}{' '}
      <span className="sr-only">{t('cropDetails.open_hint')}</span>
    </LockableActionButton>
  );
}

export default function LayoutSelectionActionBar({
  count,
  onDuplicate,
  duplicateBlockedReason,
  onDelete,
  onClear,
  disabled = false,
  selectedCrops = [],
  onChangeCropStatus,
  onRetire,
  canRetire = false,
  onCreateReminder,
  reminderBlockedReason,
  onTransplant,
  transplantBlockedReason,
  transplantButtonRef,
  barRef,
  detailsToggle,
  countButtonRef
}: LayoutSelectionActionBarProps): JSX.Element {
  const deleteDescriptionId = useId();
  const hasSelection = count > 0;
  const retire = hasSelection && canRetire ? onRetire : undefined;
  const statusTarget =
    hasSelection && selectedCrops.length > 0 && onChangeCropStatus
      ? { crops: selectedCrops, onChange: onChangeCropStatus }
      : null;

  return (
    <div
      ref={barRef}
      tabIndex={-1}
      className="layout-selection-action-bar"
      role="toolbar"
      aria-label={t('bed.layout.floating_actions_label')}
    >
      <div className="layout-selection-action-bar__summary">
        {hasSelection ? (
          <SelectionCount
            count={count}
            detailsToggle={detailsToggle}
            countButtonRef={countButtonRef}
          />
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
      </div>

      <div className="layout-selection-action-bar__actions">
        {hasSelection && (
          <>
            {onCreateReminder && (
              <BlockableActionButton
                icon="calendar_today"
                label={t('bed.layout.create_reminder')}
                blockedReason={reminderBlockedReason}
                disabled={disabled}
                onClick={onCreateReminder}
                shortcut={LAYOUT_SHORTCUT_IDS.createReminder}
              />
            )}

            {onTransplant && (
              <BlockableActionButton
                icon="potted_plant"
                label={t('transplant.action.label')}
                blockedReason={transplantBlockedReason}
                disabled={disabled}
                onClick={onTransplant}
                shortcut={LAYOUT_SHORTCUT_IDS.transplantCrops}
                buttonRef={transplantButtonRef}
              />
            )}

            {retire && (
              <LockableButton
                className="layout-selection-action-bar__button"
                disabled={disabled}
                onClick={retire}
                aria-keyshortcuts={ariaKeyShortcuts(
                  LAYOUT_SHORTCUT_IDS.retireCrops
                )}
              >
                <Icon name="sheaf_of_rice" decorative />
                <span>{t('bed.layout.retire_selection')}</span>
                <ShortcutKey id={LAYOUT_SHORTCUT_IDS.retireCrops} />
              </LockableButton>
            )}

            <BlockableActionButton
              icon="content_copy"
              label={t('bed.layout.duplicate_selection')}
              blockedReason={duplicateBlockedReason}
              disabled={disabled}
              onClick={onDuplicate}
              shortcut={LAYOUT_SHORTCUT_IDS.duplicateCrops}
            />

            <LockableButton
              className="layout-selection-action-bar__button layout-selection-action-bar__button--danger"
              disabled={disabled}
              onClick={onDelete}
              aria-keyshortcuts={ariaKeyShortcuts(
                LAYOUT_SHORTCUT_IDS.deleteCrops
              )}
              title={t('bed.layout.delete_selection_description')}
              aria-describedby={deleteDescriptionId}
            >
              <Icon name="delete" decorative />
              <span>{t('bed.layout.delete_selection')}</span>
              <ShortcutKey id={LAYOUT_SHORTCUT_IDS.deleteCrops} />
            </LockableButton>
            <span id={deleteDescriptionId} className="sr-only">
              {t('bed.layout.delete_selection_description')}
            </span>

            <LockableButton
              className="layout-selection-action-bar__button"
              disabled={disabled}
              onClick={onClear}
              aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.escape)}
            >
              <Icon name="close" decorative />
              <span>{t('bed.layout.clear_selection')}</span>
              <ShortcutKey id={LAYOUT_SHORTCUT_IDS.escape} />
            </LockableButton>
          </>
        )}
      </div>
    </div>
  );
}
