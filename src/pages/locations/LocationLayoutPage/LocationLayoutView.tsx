import { useRef, useState, type JSX } from 'react';

import LayoutDataStatus from '../../../components/beds/layout/LayoutDataStatus';
import { LAYOUT_MODES } from '../../../components/beds/layout/utils/layoutTypes';
import { useBedViewport } from '../../../components/beds/visualizer/hooks/useBedViewport';
import { useIsDesktop } from '../../../shared/hooks/useIsDesktop';
import { ToastContainer } from '../../../shared/components/Toast/ToastContainer';
import type { LocationLayoutResponse } from '../../../types/Location/LocationLayout';
import type { WeatherCoordinates } from '../../../types/Weather/Weather';
import LocationLayoutContextPanel from './components/LocationLayoutContextPanel';
import LocationLayoutHeader from './components/LocationLayoutHeader';
import LocationLayoutTopStack from './components/LocationLayoutTopStack';
import LocationLayoutViewDialogs from './components/LocationLayoutViewDialogs';
import LocationLayoutWorkspace from './components/LocationLayoutWorkspace';
import LocationOutlookTabPanel from './components/LocationOutlookTabPanel';
import LocationViewTabs from './components/LocationViewTabs';
import LocationWeatherTabPanel from './components/LocationWeatherTabPanel';
import { isGestureInProgress } from './hooks/interaction/interactionView';
import { useInteractionGuards } from './hooks/interaction/useInteractionGuards';
import { useLayoutInteraction } from './hooks/interaction/useLayoutInteraction';
import { buildLayoutDataStatusProps } from './hooks/layoutDataStatusProps';
import { LOCATION_VIEW_TABS } from './hooks/locationTabNavigation';
import * as layoutActions from './hooks/layoutWorkspaceActions';
import { useBedOutlookShortcut } from './hooks/useBedOutlookShortcut';
import { useCropAssociationInspection } from './hooks/useCropAssociationInspection';
import { useEditorGreenhouseCreation } from './hooks/useGreenhouseCreation';
import { useGreenhouseManagement } from './hooks/useGreenhouseManagement';
import { useLayoutAddPanel } from './hooks/useLayoutAddPanel';
import { useLayoutCommands } from './hooks/useLayoutCommands';
import { useLayoutEditor } from './hooks/useLayoutEditor';
import { useLayoutFitToView } from './hooks/useLayoutFitToView';
import { useLayoutBedDuplication } from './hooks/useLayoutBedDuplication';
import { useLayoutFullscreen } from './hooks/useLayoutFullscreen';
import { useLayoutModeController } from './hooks/useLayoutModeController';
import { useLayoutModeTransitions } from './hooks/useLayoutModeTransitions';
import { useLayoutPlantPlacement } from './hooks/useLayoutPlantPlacement';
import { useLayoutSelectionReminder } from './hooks/useLayoutSelectionReminder';
import { useLayoutViewSurfaces } from './hooks/useLayoutViewSurfaces';
import { useLayoutVisibilityControls } from './hooks/useLayoutVisibilityControls';
import { useLocationBedActions } from './hooks/useLocationBedActions';
import { useLocationBedCrops } from './hooks/useLocationBedCrops';
import { useLocationLayoutShortcuts } from './hooks/useLocationLayoutShortcuts';
import { useWeatherViewState } from './hooks/useWeatherViewState';

import './locationLayoutPage.css';

export interface LocationLayoutViewProps {
  readonly id: string;
  readonly etag: string;
  readonly layout: LocationLayoutResponse;
  readonly coordinates: WeatherCoordinates | null;
}

export default function LocationLayoutView(
  props: LocationLayoutViewProps
): JSX.Element {
  const { id, etag, layout, coordinates } = props;
  const weatherView = useWeatherViewState();
  const interaction = useLayoutInteraction();
  const editor = useLayoutEditor(id, etag, layout, interaction);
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
    selectedBed,
    interaction
  });

  const bedCrops = useLocationBedCrops(editor.placedBeds, layout.placedBeds);

  const placement = useLayoutPlantPlacement({
    beds: editor.placedBeds,
    cropsByBed: bedCrops.cropsByBed,
    unplacedByBed: bedCrops.unplacedByBed,
    activeBedId: selectedBedId,
    interaction
  });
  const viewSurfaces = useLayoutViewSurfaces(editor, placement, id);

  const associations = useCropAssociationInspection(
    editor.placedBeds,
    placement.associationCropsByBed
  );

  const bedActions = useLocationBedActions({
    locationId: id,
    selectedBed,
    onDeselectBed: editor.deselectBed,
    onSelectBed: editor.selectBed
  });
  const { isSaving, cancelGesture, cancelPendingPresses } =
    useInteractionGuards(
      layout,
      editor,
      bedCrops,
      placement,
      viewSurfaces.transplant.destinations.removeDestination
    );
  const transitions = useLayoutModeTransitions({
    cancelGesture,
    editor,
    placement,
    modeController,
    selectedBedId
  });

  const handleFitToView = useLayoutFitToView(
    viewport,
    editor.placedBeds,
    editor.viewBox,
    selectedBed,
    editor.placedGreenhouses
  );
  const greenhouseCreation = useEditorGreenhouseCreation(
    id,
    editor,
    viewport,
    handleFitToView
  );

  const bedDuplication = useLayoutBedDuplication({
    locationId: id,
    layout,
    editor,
    placement,
    selectedBed,
    onFitToView: handleFitToView
  });

  const workspaceActions = layoutActions.resolveWorkspaceActions({
    editor,
    placement,
    onDiscardPlanting: transitions.openDiscardPlanting
  });
  const greenhouses = useGreenhouseManagement(id, layout, editor);
  const selectionReminder = useLayoutSelectionReminder({
    selectedCrops: placement.selectedCrops,
    beds: editor.placedBeds
  });
  const commands = useLayoutCommands({
    interaction,
    editor,
    placement,
    selectedBed,
    bedActions,
    bedDuplication,
    greenhouseDialogs: greenhouses,
    selectionReminder,
    viewSurfaces,
    workspaceActions,
    isMobile,
    onViewAnomalies: handleViewAnomalies,
    onModeChange: transitions.handleModeChange,
    onFitToView: handleFitToView,
    cancelPendingPresses
  });
  useLocationLayoutShortcuts({
    interaction,
    commands,
    editor,
    placement,
    selectedBed,
    isPlanVisible: weatherView.activeTab === LOCATION_VIEW_TABS.plan
  });

  const addPanel = useLayoutAddPanel();
  const addBlockedReasonKey = layoutActions.resolveAddMenuBlockedKey(editor);

  return (
    <main
      ref={pageRef}
      className={
        fullscreen.isFullscreen
          ? 'location-layout-page location-layout-page--fullscreen'
          : 'location-layout-page'
      }
    >
      {fullscreen.isFullscreen && <ToastContainer visualOnly />}

      <LocationLayoutHeader locationName={layout.location.name} />

      <LocationViewTabs
        activeTab={weatherView.activeTab}
        onChange={weatherView.setActiveTab}
      />

      <div
        id="location-view-panel-plano"
        role="tabpanel"
        aria-labelledby="location-view-tab-plano"
        hidden={weatherView.activeTab !== LOCATION_VIEW_TABS.plan}
        className="location-layout-page__view-panel"
      >
        <LocationLayoutTopStack
          interaction={interaction}
          editor={editor}
          placement={placement}
          bedActions={bedActions}
          selectedBed={selectedBed}
          isMobile={isMobile}
          onModeChange={transitions.handleModeChange}
          onDiscardPlanting={transitions.openDiscardPlanting}
          onExportPdf={() => setIsExportOpen(true)}
          addTriggerRef={addPanel.triggerRef}
          addBlockedReasonKey={addBlockedReasonKey}
          onSelectAddOption={addPanel.open}
          onViewAnomalies={handleViewAnomalies}
          onDuplicateBed={bedDuplication.onDuplicate}
          duplicateDisabledReason={bedDuplication.blockedReason}
          duplicating={bedDuplication.isRunning}
          greenhouseDialogs={greenhouses}
          viewSurfaces={viewSurfaces}
          selectionReminder={selectionReminder}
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
            selectedBedId={selectedBedId}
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
            {...workspaceActions}
            onFitToView={handleFitToView}
            isFullscreen={fullscreen.isFullscreen}
            onToggleFullscreen={fullscreen.toggleFullscreen}
            greenhouseDialogs={greenhouses}
            viewSurfaces={viewSurfaces}
            layersProps={layoutActions.buildLayersProps(
              visibility,
              associations,
              isMobile
            )}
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
          />
        </div>
      </div>

      <LocationWeatherTabPanel
        locationId={id}
        coordinates={coordinates}
        viewState={weatherView}
      />

      <LocationOutlookTabPanel
        locationId={id}
        active={weatherView.activeTab === LOCATION_VIEW_TABS.outlook}
        layout={layout}
      />

      <LocationLayoutViewDialogs
        locationId={id}
        layout={layout}
        editor={editor}
        selectedBed={selectedBed}
        hasPendingPlanting={isPlanting && placement.hasChanges}
        isSaving={isSaving}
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
        isExportOpen={isExportOpen}
        onCloseExport={() => setIsExportOpen(false)}
      />
    </main>
  );
}
