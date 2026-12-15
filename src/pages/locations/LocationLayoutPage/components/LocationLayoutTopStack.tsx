import type { JSX } from 'react';

import CropRetirementDialog from '../../../../components/beds/layout/CropRetirementDialog';
import LayoutBrushPatternBar from '../../../../components/beds/layout/LayoutBrushPatternBar';
import LayoutSelectedBedActionBar from '../../../../components/beds/layout/LayoutSelectedBedActionBar';
import { canRotateBed } from '../../../../components/beds/layout/utils/layoutBedPresentation';
import LayoutSelectionActionBar from '../../../../components/beds/layout/LayoutSelectionActionBar';
import SowingHoleBar from '../../../../components/beds/layout/SowingHoleBar';
import SowingHolePanel from '../../../../components/beds/layout/SowingHolePanel';
import type {
  LayoutMode,
  ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import type { SelectionReminderBlock } from '../hooks/selectionReminderPlan';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import { useLayoutSelectionReminder } from '../hooks/useLayoutSelectionReminder';
import type { useLocationBedActions } from '../hooks/useLocationBedActions';
import { usePlantSeedLots } from '../../../../shared/hooks/useSeedLots';
import LayoutSelectionReminderDialog from './LayoutSelectionReminderDialog';
import LocationLayoutTopBar from './LocationLayoutTopBar';
import SeedLotRejectedDialogContainer from './SeedLotRejectedDialogContainer';

const REMINDER_BLOCK_KEYS: Record<
  Exclude<SelectionReminderBlock, 'empty'>,
  I18nKey
> = {
  severalBeds: 'bed.layout.reminder_blocked.severalBeds',
  unsaved: 'bed.layout.reminder_blocked.unsaved',
  notLiving: 'bed.layout.reminder_blocked.notLiving'
};

export interface LocationLayoutTopStackProps {
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly bedActions: ReturnType<typeof useLocationBedActions>;
  readonly selectedBed: ResolvedBed | undefined;
  readonly isMobile: boolean;
  readonly onModeChange: (mode: LayoutMode) => void;
  readonly onDiscardPlanting: () => void;
  readonly onExportPdf: () => void;
  readonly onCreateBed?: () => void;
  readonly onViewAnomalies?: () => void;
  readonly onDuplicateBed?: () => void;
  readonly duplicateDisabledReason?: string;
  readonly duplicating?: boolean;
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
  onCreateBed,
  onViewAnomalies,
  onDuplicateBed,
  duplicateDisabledReason,
  duplicating = false
}: LocationLayoutTopStackProps): JSX.Element {
  const isPosition = editor.mode === 'position';
  const isPlanting = editor.mode === 'plants';
  const offersBedOutlook =
    editor.mode === 'read' && onViewAnomalies !== undefined;
  const showSelectedBedBar = isMobile && (isPosition || offersBedOutlook);
  const selectionReminder = useLayoutSelectionReminder({
    selectedCrops: placement.selectedCrops,
    beds: editor.placedBeds
  });
  const { plan: reminderPlan } = selectionReminder;
  const reminderBlockedReason =
    reminderPlan.ok || reminderPlan.reason === 'empty'
      ? undefined
      : t(REMINDER_BLOCK_KEYS[reminderPlan.reason]);

  const activePlantId = placement.activePlant?.id;
  const plantSeedLotsQuery = usePlantSeedLots(
    isPlanting ? activePlantId : undefined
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
        onCreateBed={onCreateBed}
        isMobile={isMobile}
      />

      {showSelectedBedBar && selectedBed && (
        <LayoutSelectedBedActionBar
          bedName={selectedBed.name}
          {...(isPosition
            ? {
                onRotate: canRotateBed(selectedBed)
                  ? () => editor.rotateBedBy(selectedBed.id, 90)
                  : undefined,
                onUnplace: editor.unplaceSelected,
                onEdit: () => bedActions.setIsEditOpen(true),
                onDelete: () => bedActions.setIsDeleteOpen(true),
                onDuplicate: onDuplicateBed,
                duplicateDisabledReason
              }
            : {})}
          onDeselect={bedActions.handleDeselectBed}
          onViewAnomalies={onViewAnomalies}
          disabled={editor.saving || duplicating}
        />
      )}

      {isPlanting && placement.toolMode === 'select' && (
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

      {isPlanting &&
        placement.toolMode === 'select' &&
        (placement.holeSelection ||
          (placement.selectedCrops.length === 1 &&
            Boolean(placement.selectedCrops[0].seedLotId))) && (
          <SowingHolePanel
            count={placement.holeSelection?.crops.length}
            seedLotId={
              placement.holeSelection
                ? placement.holeSelection.crops[0]?.seedLotId
                : placement.selectedCrops[0]?.seedLotId
            }
            seeds={
              placement.holeSelection
                ? placement.holeSelection.crops.map((c, index) => ({
                    id: c.id,
                    number: index + 1,
                    isSaved: !c.isNew
                  }))
                : undefined
            }
            onRemoveSeed={(seedId) => {
              if (!placement.holeSelection) return;
              const remaining = placement.holeSelection.crops
                .filter((c) => c.id !== seedId)
                .map((c) => c.id);
              placement.removeCrops([seedId]);
              placement.selectCropIds(new Set(remaining));
            }}
            onThinSeed={(seedId) => {
              if (!placement.holeSelection) return;
              const crop = placement.holeSelection.crops.find(
                (c) => c.id === seedId
              );
              if (!crop) return;
              const remaining = placement.holeSelection.crops
                .filter((c) => c.id !== seedId)
                .map((c) => c.id);
              placement.retirement.openThinning(crop, new Set(remaining));
            }}
          />
        )}

      {isPlanting &&
        Boolean(placement.activePlant) &&
        (
          selectedBed ??
          (editor.placedBeds.length === 1 ? editor.placedBeds[0] : undefined)
        )?.bedType === 'seedbed' && (
          <SowingHoleBar
            seedsText={placement.holeSowing.seedsText}
            onSeedsTextChange={placement.holeSowing.setSeedsText}
            isValid={placement.holeSowing.isValid}
            isLoading={placement.holeSowing.isLoading}
            seedLotId={placement.holeSowing.seedLotId}
            onSeedLotChange={placement.holeSowing.setSeedLotId}
            seedLots={plantSeedLotsQuery.data}
            isSeedLotsLoading={plantSeedLotsQuery.isLoading}
            isSeedLotsError={plantSeedLotsQuery.isError}
            onRetrySeedLots={() => void plantSeedLotsQuery.refetch()}
          />
        )}

      {isPlanting && selectionReminder.selection && (
        <LayoutSelectionReminderDialog
          selection={selectionReminder.selection}
          onClose={selectionReminder.close}
        />
      )}

      {isPlanting && (
        <CropRetirementDialog
          isOpen={placement.retirement.isOpen}
          plan={placement.retirement.plan}
          onConfirm={placement.retirement.confirm}
          onCancel={placement.retirement.cancel}
        />
      )}

      {isPlanting && (
        <SeedLotRejectedDialogContainer
          isOpen={placement.seedLotCorrection.isOpen}
          items={placement.seedLotCorrection.items}
          onConfirm={placement.seedLotCorrection.confirm}
          onCancel={placement.seedLotCorrection.close}
        />
      )}

      {isPlanting && placement.toolMode === 'brush' && (
        <LayoutBrushPatternBar
          activePattern={placement.brushPattern}
          allowsPatterns={placement.brushAllowsPatterns}
          onSelectPattern={placement.setBrushPattern}
          disabled={placement.isSaving}
          isMobile={isMobile}
        />
      )}
    </div>
  );
}
