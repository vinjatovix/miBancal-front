import { useRef, useState, type JSX } from 'react';

import LayoutDataStatus from '../../../components/beds/layout/LayoutDataStatus';
import { LAYOUT_MODES } from '../../../components/beds/layout/utils/layoutTypes';
import { useBedViewport } from '../../../components/beds/visualizer/hooks/useBedViewport';
import { ControlLockContext } from '../../../shared/hooks/controlLock';
import { useIsDesktop } from '../../../shared/hooks/useIsDesktop';
import type { LocationLayoutResponse } from '../../../types/Location/LocationLayout';
import type { WeatherCoordinates } from '../../../types/Weather/Weather';
import LocationLayoutContextPanel from './components/LocationLayoutContextPanel';
import LocationLayoutPageShell from './components/LocationLayoutPageShell';
import LocationLayoutTopStack from './components/LocationLayoutTopStack';
import LocationLayoutViewDialogs from './components/LocationLayoutViewDialogs';
import LocationLayoutWorkspace from './components/LocationLayoutWorkspace';
import TouchHelpButton from './components/TouchHelpButton';
import TouchPlacingHeader from './components/TouchPlacingHeader';
import { TouchPlanBottom, TouchPlanMenu } from './components/TouchPlanChrome';
import { isGestureInProgress } from './hooks/interaction/interactionView';
import { useInteractionGuards } from './hooks/interaction/useInteractionGuards';
import { useLayoutInteraction } from './hooks/interaction/useLayoutInteraction';
import { buildLayoutDataStatusProps } from './hooks/layoutDataStatusProps';
import { LOCATION_VIEW_TABS } from './hooks/locationTabNavigation';
import * as layoutActions from './hooks/layoutWorkspaceActions';
import { useUnappliedDetails } from './hooks/cropDetails/useUnappliedDetails';
import { useBedOutlookShortcut } from './hooks/useBedOutlookShortcut';
import { useCropAssociationInspection } from './hooks/useCropAssociationInspection';
import { useLayoutAddPanel } from './hooks/useLayoutAddPanel';
import { useLayoutEditor } from './hooks/useLayoutEditor';
import { useLayoutElementActions } from './hooks/useLayoutElementActions';
import { useLayoutFitToView } from './hooks/useLayoutFitToView';
import { useLayoutFullscreen } from './hooks/useLayoutFullscreen';
import { useLayoutModeController } from './hooks/useLayoutModeController';
import { useLayoutLeaveGuard } from './hooks/useLayoutLeaveGuard';
import { useLayoutPlanActions } from './hooks/useLayoutPlanActions';
import {
  useLayoutPlanNotice,
  type PlanReloadStatus
} from './hooks/useLayoutPlanNotice';
import { useLayoutReloadWatch } from './hooks/useLayoutReloadWatch';
import { useLayoutPlantPlacement } from './hooks/useLayoutPlantPlacement';
import { useLayoutViewSurfaces } from './hooks/useLayoutViewSurfaces';
import { useLayoutVisibilityControls } from './hooks/useLayoutVisibilityControls';
import { usePlantLegend } from './hooks/usePlantLegend';
import { usePlantNumbers } from './hooks/usePlantNumbers';
import { useLocationBedCrops } from './hooks/useLocationBedCrops';
import { TOUCH_SHEETS } from './hooks/touch/touchSheets';
import { useTouchPlan } from './hooks/touch/useTouchPlan';
import { useTouchSelection } from './hooks/touch/useTouchSelection';
import { useTouchSheet } from './hooks/touch/useTouchSheet';
import { useTransplantView } from './hooks/useTransplantView';
import { useWeatherViewState } from './hooks/useWeatherViewState';

import './locationLayoutPage.css';

export interface LocationLayoutViewProps {
  readonly id: string;
  readonly etag: string;
  readonly layout: LocationLayoutResponse;
  readonly coordinates: WeatherCoordinates | null;
  readonly reload: PlanReloadStatus;
}

export default function LocationLayoutView(
  props: LocationLayoutViewProps
): JSX.Element {
  const { id, etag, layout, coordinates, reload } = props;
  const weatherView = useWeatherViewState();
  const interaction = useLayoutInteraction();
  const editor = useLayoutEditor(id, etag, layout, interaction);
  useLayoutReloadWatch(id, interaction);
  const viewport = useBedViewport();
  const isMobile = !useIsDesktop();
  const pageRef = useRef<HTMLElement>(null);
  const fullscreen = useLayoutFullscreen(
    pageRef,
    isGestureInProgress(interaction.state)
  );
  const [isExportOpen, setIsExportOpen] = useState(false);

  const modeController = useLayoutModeController({
    viewport,
    beds: editor.placedBeds,
    viewBox: editor.viewBox,
    interaction
  });

  const isPosition = editor.mode === LAYOUT_MODES.position;
  const isPlanting = editor.mode === LAYOUT_MODES.plants;
  const selectedBed = editor.placedBeds.find((b) => b.id === editor.selectedId);
  const selectedBedId = selectedBed?.id ?? null;
  const handleViewAnomalies = useBedOutlookShortcut(selectedBedId);

  const visibility = useLayoutVisibilityControls({
    locationId: id,
    etag,
    locationNorthAngle: layout.location.northAngle ?? null,
    selectedRotation: editor.selectedRotation,
    hasSelectedBed: selectedBed !== undefined,
    onRotationChange: editor.setSelectedRotation,
    onRotationEnd: editor.endBedTurn,
    selectedBed,
    interaction
  });

  const bedCrops = useLocationBedCrops(editor.placedBeds, layout.placedBeds);

  const unapplied = useUnappliedDetails();
  const draftPlacement = useLayoutPlantPlacement({
    locationId: id,
    beds: editor.placedBeds,
    cropsByBed: bedCrops.cropsByBed,
    unplacedByBed: bedCrops.unplacedByBed,
    activeBedId: selectedBedId,
    isLoadingCrops: bedCrops.isLoading,
    interaction,
    selectionHold: unapplied.selectionHold
  });
  const handleFitToView = useLayoutFitToView(
    viewport,
    editor.placedBeds,
    editor.viewBox,
    selectedBed,
    editor.placedGreenhouses
  );
  const transplantView = useTransplantView({
    viewport,
    onFitToView: handleFitToView
  });
  const draftSurfaces = useLayoutViewSurfaces(
    editor,
    draftPlacement,
    id,
    transplantView
  );
  const fitCurrentView =
    draftSurfaces.transplant.frameDestination ?? handleFitToView;

  const associations = useCropAssociationInspection(
    editor.placedBeds,
    draftPlacement.associationCropsByBed
  );

  const { isLocked, cancelGesture, cancelPendingPresses } =
    useInteractionGuards(
      layout,
      editor,
      bedCrops,
      draftPlacement,
      draftSurfaces.transplant.destinations.removeDestination
    );
  const addPanel = useLayoutAddPanel();
  const layersTriggerRef = useRef<HTMLButtonElement>(null);
  const touchSheet = useTouchSheet();
  const openExport = () => setIsExportOpen(true);
  const { bedActions, greenhouseCreation, bedDuplication, greenhouses } =
    useLayoutElementActions({
      locationId: id,
      layout,
      editor,
      placement: draftPlacement,
      viewport,
      selectedBed,
      onFitToView: handleFitToView
    });
  const {
    placement,
    hasPlanChanges,
    viewSurfaces,
    transitions,
    changeMode,
    workspaceActions,
    selectionReminder,
    cropDetails
  } = useLayoutPlanActions({
    interaction,
    editor,
    unapplied,
    placement: draftPlacement,
    modeController,
    cancelGesture,
    frameBed: (bedId) => {
      if (!isMobile) handleFitToView([bedId]);
    },
    selectedBed,
    bedActions,
    bedDuplication,
    greenhouseDialogs: greenhouses,
    viewSurfaces: draftSurfaces,
    isMobile,
    isPlanVisible: weatherView.activeTab === LOCATION_VIEW_TABS.plan,
    onViewAnomalies: handleViewAnomalies,
    onFitToView: fitCurrentView,
    viewport,
    onToggleFullscreen: fullscreen.toggleFullscreen,
    onExportPdf: openExport,
    onOpenLayers: () => {
      if (isMobile) touchSheet.open(TOUCH_SHEETS.layers);
      else layersTriggerRef.current?.click();
    },
    addTriggerRef: addPanel.triggerRef,
    cancelPendingPresses,
    isSavingNorth: visibility.isSavingNorth
  });

  const canvasRef = useRef<HTMLDivElement>(null);
  const touchSelection = useTouchSelection({
    editor,
    placement,
    selectedBed,
    bedActions,
    bedActionSources: {
      onViewAnomalies: handleViewAnomalies,
      onDuplicateBed: bedDuplication.onDuplicate,
      duplicateDisabledReason: bedDuplication.blockedReason
    },
    isDuplicating: bedDuplication.isRunning,
    greenhouseDialogs: greenhouses,
    viewSurfaces,
    selectionReminder,
    detailsPanel: cropDetails.panel
  });
  const touch = useTouchPlan({
    isMobile,
    sheet: touchSheet,
    editor,
    placement,
    viewSurfaces,
    viewport,
    canvasRef,
    isFullscreen: fullscreen.isFullscreen,
    isDirty: workspaceActions.dirty,
    selection: touchSelection,
    cropCard: cropDetails,
    changeMode,
    placeGreenhouse: greenhouseCreation.place,
    onFitToView: handleFitToView
  });
  const plantNumbers = usePlantNumbers({
    cropsByBed: bedCrops.cropsByBed,
    unplacedByBed: bedCrops.unplacedByBed,
    draftCropsByBed: placement.markedCropsByBed
  });
  const plantLegend = usePlantLegend({
    numbers: plantNumbers,
    bed: selectedBed,
    cropsByBed: placement.markedCropsByBed,
    mode: editor.mode,
    isShown: visibility.showPlants && visibility.showPlantNumbers
  });
  const layersProps = layoutActions.buildLayersProps(visibility, associations);

  const planNotice = useLayoutPlanNotice({
    phase: interaction.state.saving,
    hasPendingChanges: hasPlanChanges || editor.dirty,
    reload
  });
  const leaveGuard = useLayoutLeaveGuard({
    phase: interaction.state.saving,
    hasChangesOfMode: editor.dirty || (isPlanting && placement.hasChanges),
    hasUnapplied: cropDetails.form.hasUnapplied,
    hasPlanChanges: editor.dirty || hasPlanChanges
  });
  const addBlockedReasonKey = layoutActions.resolveAddMenuBlockedKey(editor);

  const touchChrome = touch && {
    touch,
    editor,
    placement,
    actions: workspaceActions,
    fullscreen
  };

  return (
    <ControlLockContext value={isLocked}>
      <LocationLayoutPageShell
        pageRef={pageRef}
        isFullscreen={fullscreen.isFullscreen}
        isPlacing={Boolean(touch?.isPlacing)}
        locationId={id}
        layout={layout}
        coordinates={coordinates}
        weatherView={weatherView}
        dialogs={
          <LocationLayoutViewDialogs
            locationId={id}
            layout={layout}
            editor={editor}
            selectedBed={selectedBed}
            hasPendingPlanting={isPlanting && placement.hasChanges}
            leaveGuard={leaveGuard}
            cropDetails={cropDetails}
            bedActions={bedActions}
            bedDuplication={bedDuplication}
            greenhouses={greenhouses}
            greenhouseCreation={greenhouseCreation}
            addPanel={addPanel}
            transplant={viewSurfaces.transplant}
            transitions={transitions}
            associations={associations}
            visibility={visibility}
            cropsByBed={bedCrops.cropsByBed}
            plantNumbers={plantNumbers}
            isExportOpen={isExportOpen}
            onCloseExport={() => setIsExportOpen(false)}
          />
        }
      >
        <LocationLayoutTopStack
          interaction={interaction}
          editor={editor}
          placement={placement}
          selectedBed={selectedBed}
          isMobile={isMobile}
          onModeChange={changeMode}
          workspaceActions={workspaceActions}
          onExportPdf={openExport}
          addTriggerRef={addPanel.triggerRef}
          addBlockedReasonKey={addBlockedReasonKey}
          onSelectAddOption={addPanel.open}
          viewSurfaces={viewSurfaces}
          selectionReminder={selectionReminder}
          isAskingToLeave={leaveGuard.isAsking}
          placingHeader={
            touch?.isPlacing && (
              <TouchPlacingHeader
                touch={touch}
                placement={placement}
                transplant={viewSurfaces.transplant}
              />
            )
          }
          helpButton={touch && <TouchHelpButton touch={touch} />}
          moreMenu={
            touchChrome && (
              <TouchPlanMenu
                {...touchChrome}
                viewport={viewport}
                onFitToView={fitCurrentView}
                onExportPdf={openExport}
              />
            )
          }
        />
        <LayoutDataStatus
          {...buildLayoutDataStatusProps(bedCrops, associations.status)}
        />
        <div className="location-layout-page__workspace">
          <LocationLayoutWorkspace
            interaction={interaction}
            editor={editor}
            viewport={viewport}
            visibility={visibility}
            placement={placement}
            bedActions={bedActions}
            layout={layout}
            cropsByBed={placement.markedCropsByBed}
            plantMarks={plantLegend.marks}
            plantLegend={touch ? null : plantLegend.legend}
            associationLinks={associations.links}
            associationFilterMode={associations.associationFilterMode}
            showAssociations={associations.showAssociations}
            onSelectAssociationLink={associations.setInspectedLink}
            onInspectCrop={associations.setInspectedCropId}
            onViewBedAnomalies={handleViewAnomalies}
            onDuplicateBed={bedDuplication.onDuplicate}
            duplicateDisabledReason={bedDuplication.blockedReason}
            duplicating={bedDuplication.isRunning}
            isMobile={isMobile}
            canUndo={workspaceActions.canUndo}
            onUndo={workspaceActions.onUndo}
            canRedo={workspaceActions.canRedo}
            onRedo={workspaceActions.onRedo}
            canvasRef={canvasRef}
            bottomBar={
              touchChrome && (
                <TouchPlanBottom
                  {...touchChrome}
                  plants={plantLegend.legend}
                  transplant={viewSurfaces.transplant}
                />
              )
            }
            onFitToView={fitCurrentView}
            onGestureCancel={cancelGesture}
            isFullscreen={fullscreen.isFullscreen}
            onToggleFullscreen={fullscreen.toggleFullscreen}
            greenhouseDialogs={greenhouses}
            viewSurfaces={viewSurfaces}
            planNotice={planNotice}
            layersTriggerRef={layersTriggerRef}
            layersProps={layersProps}
          />

          <LocationLayoutContextPanel
            isPlanting={isPlanting}
            isPosition={isPosition}
            selectedBed={selectedBed}
            editor={editor}
            placement={placement}
            isMobile={isMobile}
            onPlaceGreenhouse={greenhouseCreation.place}
            greenhouseDialogs={greenhouses}
            viewSurfaces={viewSurfaces}
            cropDetails={cropDetails}
            touch={touch}
            layersProps={layersProps}
          />
        </div>
      </LocationLayoutPageShell>
    </ControlLockContext>
  );
}
