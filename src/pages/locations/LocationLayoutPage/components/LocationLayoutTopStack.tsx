import type { JSX, RefObject } from 'react';

import CropRetirementDialog from '../../../../components/beds/layout/CropRetirementDialog';
import { SOWING_HOLE_BAR_VARIANTS } from '../../../../components/beds/layout/sowingHoleBarVariants';
import LayoutBrushPatternBar from '../../../../components/beds/layout/LayoutBrushPatternBar';
import { bedActions as buildBedActions } from '../../../../components/beds/layout/bedActionItems';
import LayoutSelectedBedActionBar from '../../../../components/beds/layout/LayoutSelectedBedActionBar';
import { canRotateBed } from '../../../../components/beds/layout/utils/layoutBedPresentation';
import * as LayoutTypes from '../../../../components/beds/layout/utils/layoutTypes';
import type { I18nKey } from '../../../../i18n/core/types';
import {
  areModesLocked,
  areToolsLocked
} from '../hooks/interaction/interactionView';
import { ITEM_KINDS } from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayoutInteraction } from '../hooks/interaction/useLayoutInteraction';
import { sowingSurfacesFor } from '../hooks/sowingSurfaces';
import {
  useGreenhouseCanvasProps,
  type GreenhouseDialogOpeners
} from '../hooks/useGreenhouseCanvasProps';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { useLocationBedActions } from '../hooks/useLocationBedActions';
import type { AddOption } from './layoutAddOptions';
import LayoutSelectionSurface from './LayoutSelectionSurface';
import LocationLayoutTopBar from './LocationLayoutTopBar';
import SeedLotRejectedDialogContainer from './SeedLotRejectedDialogContainer';
import SowingHoleBarContainer from './SowingHoleBarContainer';
import SowingHolePanelContainer from './SowingHolePanelContainer';
import UnplacedCropsPanelContainer from './UnplacedCropsPanelContainer';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';

export interface LocationLayoutTopStackProps {
  readonly interaction?: LayoutInteraction;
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
  readonly viewSurfaces?: LayoutViewSurfaces;
}

export default function LocationLayoutTopStack({
  interaction,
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
  greenhouseDialogs,
  viewSurfaces
}: LocationLayoutTopStackProps): JSX.Element {
  const isPosition = editor.mode === LayoutTypes.LAYOUT_MODES.position;
  const isPlanting = editor.mode === LayoutTypes.LAYOUT_MODES.plants;
  const showSelectedBedBar =
    isMobile &&
    (isPosition ||
      (editor.mode === LayoutTypes.LAYOUT_MODES.read &&
        Boolean(onViewAnomalies)));

  const toolsLocked = areToolsLocked(interaction?.state);
  const surfaces = sowingSurfacesFor({ editor, placement, selectedBed });
  const isTransplantPlacing = viewSurfaces?.transplant.isPlacing ?? false;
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
        isTransplantPlacing={isTransplantPlacing}
        modesLocked={areModesLocked(interaction?.state)}
        toolsLocked={toolsLocked}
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
          kind={ITEM_KINDS.greenhouse}
          actions={greenhouseActions}
          onDeselect={editor.deselectBed}
          disabled={editor.saving}
        />
      )}

      <LayoutSelectionSurface
        placement={placement}
        beds={editor.placedBeds}
        showBar={surfaces.selectionBar}
        locked={toolsLocked}
        transplant={viewSurfaces?.transplant}
      />

      {surfaces.holeCard && isMobile && (
        <SowingHolePanelContainer
          placement={placement}
          transplant={viewSurfaces?.transplant}
        />
      )}

      {isPlanting && isMobile && viewSurfaces && (
        <UnplacedCropsPanelContainer
          {...{ placement, surfaces: viewSurfaces }}
        />
      )}

      {surfaces.sowingControls && isMobile && !isTransplantPlacing && (
        <SowingHoleBarContainer
          placement={placement}
          variant={SOWING_HOLE_BAR_VARIANTS.bar}
        />
      )}

      {isPlanting && (
        <>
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

      {surfaces.patternBar && !isTransplantPlacing && (
        <LayoutBrushPatternBar
          activePattern={placement.brushPattern}
          onSelectPattern={placement.setBrushPattern}
          disabled={placement.isSaving || toolsLocked}
          isMobile={isMobile}
        />
      )}
    </div>
  );
}
