import type { JSX, ReactNode, RefObject } from 'react';

import CropRetirementDialog from '../../../../components/beds/layout/CropRetirementDialog';
import { SOWING_HOLE_BAR_VARIANTS } from '../../../../components/beds/layout/sowingHoleBarVariants';
import LayoutBrushPatternBar from '../../../../components/beds/layout/LayoutBrushPatternBar';
import LayoutSelectedBedActionBar from '../../../../components/beds/layout/LayoutSelectedBedActionBar';
import * as LayoutTypes from '../../../../components/beds/layout/utils/layoutTypes';
import type { I18nKey } from '../../../../i18n/core/types';
import {
  areModesLocked,
  areToolsLocked,
  isPatternLocked
} from '../hooks/interaction/interactionView';
import { ITEM_KINDS } from '../../../../components/beds/layout/utils/layoutTypes';
import type { CropDetailsPanel } from '../hooks/cropDetails/useCropDetailsPanel';
import { isPlanLocked } from '../hooks/interaction/planSaving';
import { isSaveInProgress } from '../hooks/interaction/savePhases';
import type { LayoutInteraction } from '../hooks/interaction/useLayoutInteraction';
import { patternControlOf } from '../hooks/patternControl';
import { selectedBedActions } from '../hooks/selectedBedActions';
import { sowingSurfacesFor } from '../hooks/sowingSurfaces';
import {
  useGreenhouseCanvasProps,
  type GreenhouseDialogOpeners
} from '../hooks/useGreenhouseCanvasProps';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { LayoutSelectionReminder } from '../hooks/useLayoutSelectionReminder';
import type { useLocationBedActions } from '../hooks/useLocationBedActions';
import type { AddOption } from './layoutAddOptions';
import LayoutSelectionSurface from './LayoutSelectionSurface';
import LocationLayoutTopBar from './LocationLayoutTopBar';
import NewCropFold from './NewCropFold';
import SeedLotRejectedDialogContainer from './SeedLotRejectedDialogContainer';
import SowingHoleBarContainer from './SowingHoleBarContainer';
import SowingHolePanelContainer from './SowingHolePanelContainer';
import TouchPlacingBar from './TouchPlacingBar';
import type { WorkspaceActionProps } from '../hooks/layoutWorkspaceActions';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import type { PlacingBatchControls } from '../hooks/touch/usePlacingBatch';

export interface LocationLayoutTopStackProps {
  readonly interaction?: LayoutInteraction;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly bedActions: ReturnType<typeof useLocationBedActions>;
  readonly selectedBed: LayoutTypes.ResolvedBed | undefined;
  readonly isMobile: boolean;
  readonly onModeChange: (mode: LayoutTypes.LayoutMode) => void;
  readonly workspaceActions: WorkspaceActionProps;
  readonly isAskingToLeave?: boolean;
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
  readonly selectionReminder: LayoutSelectionReminder;
  readonly detailsPanel?: CropDetailsPanel;
  readonly moreMenu?: ReactNode;
  readonly placing?: PlacingBatchControls;
}

export default function LocationLayoutTopStack({
  interaction,
  editor,
  placement,
  bedActions,
  selectedBed,
  isMobile,
  onModeChange,
  workspaceActions,
  isAskingToLeave = false,
  onExportPdf,
  addTriggerRef,
  addBlockedReasonKey,
  onSelectAddOption,
  onViewAnomalies,
  onDuplicateBed,
  duplicateDisabledReason,
  duplicating = false,
  greenhouseDialogs,
  viewSurfaces,
  selectionReminder,
  detailsPanel,
  moreMenu,
  placing
}: LocationLayoutTopStackProps): JSX.Element {
  const isPosition = editor.mode === LayoutTypes.LAYOUT_MODES.position;
  const isPlanting = editor.mode === LayoutTypes.LAYOUT_MODES.plants;
  const showSelectedBedBar =
    isMobile &&
    (isPosition ||
      (editor.mode === LayoutTypes.LAYOUT_MODES.read &&
        Boolean(onViewAnomalies)));

  const isLocked = isPlanLocked(interaction?.state);
  const isSaving =
    interaction !== undefined && isSaveInProgress(interaction.state.saving);
  const toolsLocked = areToolsLocked(interaction?.state);
  const surfaces = sowingSurfacesFor({ editor, placement, selectedBed });
  const isTransplantPlacing = viewSurfaces?.transplant.isPlacing ?? false;
  const patternControl = patternControlOf(placement, viewSurfaces?.transplant);
  const showsPatterns =
    !isMobile || isTransplantPlacing || placement.activePlant !== null;
  const { greenhouseActions } = useGreenhouseCanvasProps(
    editor,
    isLocked,
    greenhouseDialogs
  );
  const selectedGreenhouse = editor.placedGreenhouses.find(
    (item) => item.id === editor.selectedGreenhouseId
  );

  if (placing?.view) {
    return (
      <div className="location-layout-page__top-stack">
        <TouchPlacingBar view={placing.view} onFinish={placing.finish} />
      </div>
    );
  }

  return (
    <div className="location-layout-page__top-stack">
      <LocationLayoutTopBar
        mode={editor.mode}
        onModeChange={onModeChange}
        isPlanting={isPlanting}
        isPosition={isPosition}
        toolMode={placement.toolMode}
        onSelectToolMode={placement.setToolMode}
        isSavingPlacement={isSaving}
        hasPlantingChanges={workspaceActions.dirty}
        pendingPlantingCount={placement.pendingCount}
        onSavePlanting={workspaceActions.onSave}
        onDiscardPlanting={workspaceActions.onDiscard}
        hasPositionChanges={editor.dirty}
        isSavingPosition={isSaving}
        onSavePosition={workspaceActions.onSave}
        onDiscardPosition={workspaceActions.onDiscard}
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
        moreMenu={moreMenu}
        isTransplantPlacing={isTransplantPlacing}
        modesLocked={areModesLocked(interaction?.state)}
        toolsLocked={toolsLocked}
        isSaveBlocked={workspaceActions.isSaveBlocked}
      />

      {showSelectedBedBar && selectedBed && (
        <LayoutSelectedBedActionBar
          itemName={selectedBed.name}
          actions={selectedBedActions({
            editor,
            bedActions,
            selectedBed,
            onViewAnomalies,
            onDuplicateBed,
            duplicateDisabledReason
          })}
          onDeselect={bedActions.handleDeselectBed}
          disabled={isLocked || duplicating}
        />
      )}

      {isMobile && isPosition && selectedGreenhouse && greenhouseActions && (
        <LayoutSelectedBedActionBar
          itemName={selectedGreenhouse.name}
          kind={ITEM_KINDS.greenhouse}
          actions={greenhouseActions}
          onDeselect={editor.deselectBed}
          disabled={isLocked}
        />
      )}

      <LayoutSelectionSurface
        placement={placement}
        selectionReminder={selectionReminder}
        showBar={surfaces.selectionBar}
        locked={toolsLocked}
        transplant={viewSurfaces?.transplant}
        detailsPanel={isMobile ? detailsPanel : undefined}
      />

      {surfaces.holeCard && isMobile && (
        <SowingHolePanelContainer
          placement={placement}
          transplant={viewSurfaces?.transplant}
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
            isOpen={placement.seedLotCorrection.isOpen && !isAskingToLeave}
            items={placement.seedLotCorrection.items}
            onConfirm={placement.seedLotCorrection.confirm}
            onCancel={placement.seedLotCorrection.close}
          />
        </>
      )}

      {surfaces.patternBar && showsPatterns && (
        <LayoutBrushPatternBar
          activePattern={patternControl.active}
          onSelectPattern={patternControl.choose}
          disabled={isLocked || isPatternLocked(interaction?.state)}
          isMobile={isMobile}
          dayField={
            isMobile &&
            surfaces.sowingDay && <NewCropFold placement={placement} />
          }
        />
      )}
    </div>
  );
}
