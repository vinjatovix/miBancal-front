import type { JSX, ReactNode, RefObject } from 'react';

import CropRetirementDialog from '../../../../components/beds/layout/CropRetirementDialog';
import { SOWING_HOLE_BAR_VARIANTS } from '../../../../components/beds/layout/sowingHoleBarVariants';
import LayoutBrushPatternBar from '../../../../components/beds/layout/LayoutBrushPatternBar';
import * as LayoutTypes from '../../../../components/beds/layout/utils/layoutTypes';
import type { I18nKey } from '../../../../i18n/core/types';
import {
  areModesLocked,
  areToolsLocked,
  isPatternLocked
} from '../hooks/interaction/interactionView';
import { isPlanLocked } from '../hooks/interaction/planSaving';
import { isSaveInProgress } from '../hooks/interaction/savePhases';
import type { LayoutInteraction } from '../hooks/interaction/useLayoutInteraction';
import { patternControlOf } from '../hooks/patternControl';
import { sowingSurfacesFor } from '../hooks/sowingSurfaces';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { LayoutSelectionReminder } from '../hooks/useLayoutSelectionReminder';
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
  readonly selectedBed: LayoutTypes.ResolvedBed | undefined;
  readonly isMobile: boolean;
  readonly onModeChange: (mode: LayoutTypes.LayoutMode) => void;
  readonly workspaceActions: WorkspaceActionProps;
  readonly isAskingToLeave?: boolean;
  readonly onExportPdf: () => void;
  readonly addTriggerRef: RefObject<HTMLButtonElement | null>;
  readonly addBlockedReasonKey: I18nKey | null;
  readonly onSelectAddOption: (option: AddOption) => void;
  readonly viewSurfaces?: LayoutViewSurfaces;
  readonly selectionReminder: LayoutSelectionReminder;
  readonly moreMenu?: ReactNode;
  readonly placing?: PlacingBatchControls;
}

export default function LocationLayoutTopStack({
  interaction,
  editor,
  placement,
  selectedBed,
  isMobile,
  onModeChange,
  workspaceActions,
  isAskingToLeave = false,
  onExportPdf,
  addTriggerRef,
  addBlockedReasonKey,
  onSelectAddOption,
  viewSurfaces,
  selectionReminder,
  moreMenu,
  placing
}: LocationLayoutTopStackProps): JSX.Element {
  const isPosition = editor.mode === LayoutTypes.LAYOUT_MODES.position;
  const isPlanting = editor.mode === LayoutTypes.LAYOUT_MODES.plants;
  const isLocked = isPlanLocked(interaction?.state);
  const isSaving =
    interaction !== undefined && isSaveInProgress(interaction.state.saving);
  const toolsLocked = areToolsLocked(interaction?.state);
  const surfaces = sowingSurfacesFor({ editor, placement, selectedBed });
  const isTransplantPlacing = viewSurfaces?.transplant.isPlacing ?? false;
  const patternControl = patternControlOf(placement, viewSurfaces?.transplant);
  const showsPatterns =
    !isMobile || isTransplantPlacing || placement.activePlant !== null;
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

      <LayoutSelectionSurface
        placement={placement}
        selectionReminder={selectionReminder}
        showBar={!isMobile && surfaces.selectionBar}
        locked={toolsLocked}
        transplant={viewSurfaces?.transplant}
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
