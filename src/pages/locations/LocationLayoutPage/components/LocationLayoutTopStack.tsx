import type { JSX, RefObject } from 'react';

import CropRetirementDialog from '../../../../components/beds/layout/CropRetirementDialog';
import LayoutBrushPatternBar from '../../../../components/beds/layout/LayoutBrushPatternBar';
import { bedActions as buildBedActions } from '../../../../components/beds/layout/bedActionItems';
import LayoutSelectedBedActionBar from '../../../../components/beds/layout/LayoutSelectedBedActionBar';
import { canRotateBed } from '../../../../components/beds/layout/utils/layoutBedPresentation';
import LayoutSelectionActionBar from '../../../../components/beds/layout/LayoutSelectionActionBar';
import type * as LayoutTypes from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import type { SelectionReminderBlock } from '../hooks/selectionReminderPlan';
import { sowingSurfacesFor } from '../hooks/sowingSurfaces';
import {
  useGreenhouseCanvasProps,
  type GreenhouseDialogOpeners
} from '../hooks/useGreenhouseCanvasProps';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import { useLayoutSelectionReminder } from '../hooks/useLayoutSelectionReminder';
import type { useLocationBedActions } from '../hooks/useLocationBedActions';
import type { AddOption } from './layoutAddOptions';
import LayoutSelectionReminderDialog from './LayoutSelectionReminderDialog';
import LocationLayoutTopBar from './LocationLayoutTopBar';
import SeedLotRejectedDialogContainer from './SeedLotRejectedDialogContainer';
import SowingHoleBarContainer from './SowingHoleBarContainer';
import SowingHolePanelContainer from './SowingHolePanelContainer';

type ReminderBlock = Exclude<SelectionReminderBlock, 'empty'>;
const REMINDER_BLOCK_KEYS: Record<ReminderBlock, I18nKey> = {
  severalBeds: 'bed.layout.reminder_blocked.severalBeds',
  unsaved: 'bed.layout.reminder_blocked.unsaved',
  notLiving: 'bed.layout.reminder_blocked.notLiving'
};

export interface LocationLayoutTopStackProps {
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly bedActions: ReturnType<typeof useLocationBedActions>;
  readonly selectedBed: LayoutTypes.ResolvedBed | undefined;
  readonly isMobile: boolean;
  readonly onModeChange: (mode: LayoutTypes.LayoutMode) => void;
  readonly onDiscardPlanting: () => void;
  readonly onExportPdf: () => void;
  readonly addTriggerRef: RefObject<HTMLButtonElement | null>;
  readonly addBlockedReasonKey: I18nKey | null;
  readonly onSelectAddOption: (option: AddOption) => void;
  readonly onViewAnomalies?: () => void;
  readonly onDuplicateBed?: () => void;
  readonly duplicateDisabledReason?: string;
  readonly duplicating?: boolean;
  readonly greenhouseDialogs?: GreenhouseDialogOpeners;
}

export default function LocationLayoutTopStack({
  editor,
  placement,
  bedActions,
  selectedBed,
  isMobile,
  onModeChange,
  onDiscardPlanting,
  onExportPdf,
  addTriggerRef,
  addBlockedReasonKey,
  onSelectAddOption,
  onViewAnomalies,
  onDuplicateBed,
  duplicateDisabledReason,
  duplicating = false,
  greenhouseDialogs
}: LocationLayoutTopStackProps): JSX.Element {
  const isPosition = editor.mode === 'position';
  const isPlanting = editor.mode === 'plants';
  const showSelectedBedBar =
    isMobile &&
    (isPosition || (editor.mode === 'read' && Boolean(onViewAnomalies)));
  const selectionReminder = useLayoutSelectionReminder({
    selectedCrops: placement.selectedCrops,
    beds: editor.placedBeds
  });
  const { plan: reminderPlan } = selectionReminder;
  const reminderBlockedReason =
    reminderPlan.ok || reminderPlan.reason === 'empty'
      ? undefined
      : t(REMINDER_BLOCK_KEYS[reminderPlan.reason]);

  const surfaces = sowingSurfacesFor({ editor, placement, selectedBed });
  const { greenhouseActions } = useGreenhouseCanvasProps(
    editor,
    greenhouseDialogs
  );
  const selectedGreenhouse = editor.placedGreenhouses.find(
    (item) => item.id === editor.selectedGreenhouseId
  );

  return (
    <div className="location-layout-page__top-stack">
      <LocationLayoutTopBar
        mode={editor.mode}
        onModeChange={onModeChange}
        isPlanting={isPlanting}
        isPosition={isPosition}
        toolMode={placement.toolMode}
        onSelectToolMode={placement.setToolMode}
        isSavingPlacement={placement.isSaving}
        hasPlantingChanges={placement.hasChanges}
        pendingPlantingCount={placement.pendingCount}
        onSavePlanting={() => void placement.save()}
        onDiscardPlanting={onDiscardPlanting}
        hasPositionChanges={editor.dirty}
        isSavingPosition={editor.saving}
        onSavePosition={editor.save}
        onDiscardPosition={editor.promptDiscard}
        gridSnapEnabled={editor.gridSnapEnabled}
        onToggleGridSnap={editor.toggleGridSnap}
        neighborSnapEnabled={editor.neighborSnapEnabled}
        onToggleNeighborSnap={editor.toggleNeighborSnap}
        onExportPdf={onExportPdf}
        exportDisabled={editor.placedBeds.length === 0}
        addTriggerRef={addTriggerRef}
        addBlockedReasonKey={addBlockedReasonKey}
        onSelectAddOption={onSelectAddOption}
        isMobile={isMobile}
      />

      {showSelectedBedBar && selectedBed && (
        <LayoutSelectedBedActionBar
          itemName={selectedBed.name}
          actions={buildBedActions({
            ...(isPosition
              ? {
                  onRotate: canRotateBed(selectedBed)
                    ? () => editor.rotateBedBy(selectedBed.id, 90)
                    : undefined,
                  onUnplace: editor.unplaceSelected,
                  onEdit: () => bedActions.setIsEditOpen(true),
                  onDelete: () => bedActions.setIsDeleteOpen(true),
                  onDuplicateBed,
                  duplicateBedDisabledReason: duplicateDisabledReason
                }
              : {}),
            onViewAnomalies
          })}
          onDeselect={bedActions.handleDeselectBed}
          disabled={editor.saving || duplicating}
        />
      )}

      {isMobile && isPosition && selectedGreenhouse && greenhouseActions && (
        <LayoutSelectedBedActionBar
          itemName={selectedGreenhouse.name}
          kind="greenhouse"
          actions={greenhouseActions}
          onDeselect={editor.deselectBed}
          disabled={editor.saving}
        />
      )}

      {surfaces.selectionBar && (
        <LayoutSelectionActionBar
          count={placement.selectedCropCount}
          onDuplicate={() => placement.duplicateSelectedCrops()}
          onDelete={() => placement.deleteSelectedCrops()}
          onClear={placement.clearSelection}
          disabled={placement.isSaving}
          selectedCrops={placement.selectedCrops.map((crop) => ({
            name: crop.commonName,
            status: crop.growthStatus
          }))}
          onChangeCropStatus={placement.changeSelectedCropsStatus}
          onRetire={placement.retirement.open}
          canRetire={placement.retirement.canRetire}
          onCreateReminder={selectionReminder.open}
          reminderBlockedReason={reminderBlockedReason}
        />
      )}

      {surfaces.holeCard && isMobile && (
        <SowingHolePanelContainer placement={placement} />
      )}

      {surfaces.sowingControls && isMobile && (
        <SowingHoleBarContainer placement={placement} variant="bar" />
      )}

      {isPlanting && (
        <>
          {selectionReminder.selection && (
            <LayoutSelectionReminderDialog
              selection={selectionReminder.selection}
              onClose={selectionReminder.close}
            />
          )}
          <CropRetirementDialog
            isOpen={placement.retirement.isOpen}
            plan={placement.retirement.plan}
            onConfirm={placement.retirement.confirm}
            onCancel={placement.retirement.cancel}
          />
          <SeedLotRejectedDialogContainer
            isOpen={placement.seedLotCorrection.isOpen}
            items={placement.seedLotCorrection.items}
            onConfirm={placement.seedLotCorrection.confirm}
            onCancel={placement.seedLotCorrection.close}
          />
        </>
      )}

      {surfaces.patternBar && (
        <LayoutBrushPatternBar
          activePattern={placement.brushPattern}
          onSelectPattern={placement.setBrushPattern}
          disabled={placement.isSaving}
          isMobile={isMobile}
        />
      )}
    </div>
  );
}
