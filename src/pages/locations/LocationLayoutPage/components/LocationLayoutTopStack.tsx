import type { JSX } from 'react';

import CropRetirementDialog from '../../../../components/beds/layout/CropRetirementDialog';
import LayoutBrushPatternBar from '../../../../components/beds/layout/LayoutBrushPatternBar';
import LayoutSelectedBedActionBar from '../../../../components/beds/layout/LayoutSelectedBedActionBar';
import LayoutSelectionActionBar from '../../../../components/beds/layout/LayoutSelectionActionBar';
import type {
  LayoutMode,
  ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { useLocationBedActions } from '../hooks/useLocationBedActions';
import LocationLayoutTopBar from './LocationLayoutTopBar';

export interface LocationLayoutTopStackProps {
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly bedActions: ReturnType<typeof useLocationBedActions>;
  readonly selectedBed: ResolvedBed | undefined;
  readonly isMobile: boolean;
  readonly onModeChange: (mode: LayoutMode) => void;
  readonly onDiscardPlanting: () => void;
  readonly onExportPdf: () => void;
  readonly onViewAnomalies?: () => void;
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
  onViewAnomalies
}: LocationLayoutTopStackProps): JSX.Element {
  const isPosition = editor.mode === 'position';
  const isPlanting = editor.mode === 'plants';
  const offersBedOutlook =
    editor.mode === 'read' && onViewAnomalies !== undefined;
  const showSelectedBedBar = isMobile && (isPosition || offersBedOutlook);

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
        isMobile={isMobile}
      />

      {showSelectedBedBar && selectedBed && (
        <LayoutSelectedBedActionBar
          bedName={selectedBed.name}
          {...(isPosition
            ? {
                onRotate: () => editor.rotateBedBy(selectedBed.id, 90),
                onUnplace: editor.unplaceSelected,
                onEdit: () => bedActions.setIsEditOpen(true),
                onDelete: () => bedActions.setIsDeleteOpen(true)
              }
            : {})}
          onDeselect={bedActions.handleDeselectBed}
          onViewAnomalies={onViewAnomalies}
          disabled={editor.saving}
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

      {isPlanting && placement.toolMode === 'brush' && (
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
