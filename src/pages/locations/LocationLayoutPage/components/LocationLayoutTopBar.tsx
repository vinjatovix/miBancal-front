import type { JSX, ReactNode, RefObject } from 'react';

import ShortcutKey from '../../../../components/beds/layout/shortcuts/ShortcutKey';
import { ariaKeyShortcuts } from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import SnapToggle from '../../../../components/beds/layout/SnapToggle';
import PlantingToolSelector from '../../../../components/beds/visualizer/PlantingToolSelector';
import type { LayoutMode } from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import Button from '../../../../shared/components/Button/Button';
import LockableActionButton from '../../../../shared/components/LockableButton/LockableActionButton';
import type { PlantingToolMode } from '../../../../types/PlantInstance/brushSelectionTypes';
import LayoutAddMenu from './LayoutAddMenu';
import type { AddOption } from './layoutAddOptions';
import LayoutKeyboardHelp from './LayoutKeyboardHelp';
import LayoutModeSegmentedControl from './LayoutModeSegmentedControl';
import LayoutTopBar from './LayoutTopBar';

export interface LocationLayoutTopBarProps {
  readonly mode: LayoutMode;
  readonly onModeChange: (mode: LayoutMode) => void;
  readonly isPlanting: boolean;
  readonly isPosition: boolean;
  readonly toolMode: PlantingToolMode;
  readonly onSelectToolMode: (mode: PlantingToolMode) => void;
  readonly isSavingPlacement: boolean;
  readonly hasPlantingChanges: boolean;
  readonly pendingPlantingCount: number;
  readonly onSavePlanting: () => void;
  readonly onDiscardPlanting: () => void;
  readonly hasPositionChanges: boolean;
  readonly isSavingPosition: boolean;
  readonly onSavePosition: () => void;
  readonly onDiscardPosition: () => void;
  readonly gridSnapEnabled: boolean;
  readonly onToggleGridSnap: () => void;
  readonly neighborSnapEnabled: boolean;
  readonly onToggleNeighborSnap: () => void;
  readonly onExportPdf: () => void;
  readonly exportDisabled?: boolean;
  readonly addTriggerRef: RefObject<HTMLButtonElement | null>;
  readonly addBlockedReasonKey: I18nKey | null;
  readonly onSelectAddOption: (option: AddOption) => void;
  readonly isMobile?: boolean;
  readonly moreMenu?: ReactNode;
  readonly helpButton?: ReactNode;
  readonly isTransplantPlacing?: boolean;
  readonly modesLocked?: boolean;
  readonly toolsLocked?: boolean;
  readonly isSaveBlocked?: boolean;
}

function resolveSavePlantingLabel(
  isSaving: boolean,
  pendingCount: number
): string {
  if (isSaving) return t('bed.placement.saving');
  if (pendingCount === 0) return t('bed.placement.save_changes');
  return t('bed.placement.save_changes_count', {
    count: String(pendingCount)
  });
}

export default function LocationLayoutTopBar({
  mode,
  onModeChange,
  isPlanting,
  isPosition,
  toolMode,
  onSelectToolMode,
  isSavingPlacement,
  hasPlantingChanges,
  pendingPlantingCount,
  onSavePlanting,
  onDiscardPlanting,
  hasPositionChanges,
  isSavingPosition,
  onSavePosition,
  onDiscardPosition,
  gridSnapEnabled,
  onToggleGridSnap,
  neighborSnapEnabled,
  onToggleNeighborSnap,
  onExportPdf,
  exportDisabled = false,
  addTriggerRef,
  addBlockedReasonKey,
  onSelectAddOption,
  isMobile = false,
  moreMenu,
  helpButton,
  isTransplantPlacing = false,
  modesLocked = false,
  toolsLocked = false,
  isSaveBlocked = false
}: LocationLayoutTopBarProps): JSX.Element {
  const isPlantingLocked = isSavingPlacement || isTransplantPlacing;
  return (
    <LayoutTopBar
      leftZone={
        <>
          {helpButton}
          <LayoutModeSegmentedControl
            mode={mode}
            onChange={onModeChange}
            disabled={isTransplantPlacing || modesLocked}
          />
        </>
      }
      centerZone={
        isPlanting && !isMobile ? (
          <PlantingToolSelector
            activeMode={toolMode}
            onSelectMode={onSelectToolMode}
            disabled={isPlantingLocked || toolsLocked}
          />
        ) : null
      }
      rightZone={
        <>
          {!isMobile && isPlanting && (
            <div className="location-layout-page__save-actions">
              <LockableActionButton
                variant="secondary"
                size="sm"
                onClick={onDiscardPlanting}
                disabled={!hasPlantingChanges || isPlantingLocked}
              >
                {t('bed.placement.discard_changes')}
              </LockableActionButton>
              <LockableActionButton
                variant="primary"
                size="sm"
                icon="save"
                onClick={onSavePlanting}
                aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.save)}
                disabled={!hasPlantingChanges || isPlantingLocked}
                isBlocked={isSaveBlocked}
              >
                {resolveSavePlantingLabel(
                  isSavingPlacement,
                  pendingPlantingCount
                )}
                <ShortcutKey id={LAYOUT_SHORTCUT_IDS.save} />
              </LockableActionButton>
            </div>
          )}
          {!isMobile && !isPlanting && (isPosition || hasPositionChanges) && (
            <div className="location-layout-page__save-actions">
              <LockableActionButton
                variant="secondary"
                size="sm"
                onClick={onDiscardPosition}
                disabled={!hasPositionChanges || isSavingPosition}
              >
                {t('bed.layout.discard')}
              </LockableActionButton>
              <LockableActionButton
                variant="primary"
                size="sm"
                icon="save"
                onClick={onSavePosition}
                aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.save)}
                disabled={!hasPositionChanges || isSavingPosition}
                isBlocked={isSaveBlocked}
              >
                {isSavingPosition
                  ? t('bed.layout.saving')
                  : t('bed.placement.save_changes')}
                <ShortcutKey id={LAYOUT_SHORTCUT_IDS.save} />
              </LockableActionButton>
            </div>
          )}
          {!isMobile && isPosition && (
            <fieldset
              className="layout-snap-toggle-group"
              aria-label={t('bed.layout.snap_group_label')}
            >
              <SnapToggle
                enabled={gridSnapEnabled}
                onToggle={onToggleGridSnap}
                glyph="magnet"
                secondaryGlyph="magnet-grid"
                label={t('bed.layout.grid_snap_label')}
                shortLabel={t('bed.layout.grid_snap_short')}
                shortcut={LAYOUT_SHORTCUT_IDS.gridSnap}
              />
              <SnapToggle
                enabled={neighborSnapEnabled}
                onToggle={onToggleNeighborSnap}
                glyph="magnet"
                secondaryGlyph="magnet-beds"
                label={t('bed.layout.neighbor_snap_label')}
                shortLabel={t('bed.layout.neighbor_snap_short')}
                shortcut={LAYOUT_SHORTCUT_IDS.neighborSnap}
              />
            </fieldset>
          )}
          {!isPlanting && (
            <LayoutAddMenu
              triggerRef={addTriggerRef}
              blockedReasonKey={addBlockedReasonKey}
              onSelect={onSelectAddOption}
              iconOnly={isMobile}
            />
          )}
          {!isMobile && (
            <Button
              variant="secondary"
              size="sm"
              icon="description"
              onClick={onExportPdf}
              disabled={exportDisabled}
              aria-keyshortcuts={ariaKeyShortcuts(
                LAYOUT_SHORTCUT_IDS.exportPdf
              )}
            >
              {t('bed.export.button_label')}
              <ShortcutKey id={LAYOUT_SHORTCUT_IDS.exportPdf} />
            </Button>
          )}
          {moreMenu}
          <LayoutKeyboardHelp />
        </>
      }
    />
  );
}
