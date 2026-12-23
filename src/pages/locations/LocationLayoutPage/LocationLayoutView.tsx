import { useRef, useState, type JSX } from 'react';

import BedDuplicationDialog from '../../../components/beds/layout/BedDuplicationDialog/BedDuplicationDialog';
import LayoutDataStatus from '../../../components/beds/layout/LayoutDataStatus';
import { LAYOUT_MODES } from '../../../components/beds/layout/utils/layoutTypes';
import { useBedViewport } from '../../../components/beds/visualizer/hooks/useBedViewport';
import { t } from '../../../i18n/core/t';
import { useIsDesktop } from '../../../shared/hooks/useIsDesktop';
import { ToastContainer } from '../../../shared/components/Toast/ToastContainer';
import type { LocationLayoutResponse } from '../../../types/Location/LocationLayout';
import type { WeatherCoordinates } from '../../../types/Weather/Weather';
import BedPdfExportModal from './components/BedPdfExportModal/BedPdfExportModal';
import LayoutAddPanel from './components/LayoutAddPanel';
import LocationLayoutContextPanel from './components/LocationLayoutContextPanel';
import LocationLayoutDialogs from './components/LocationLayoutDialogs';
import LocationLayoutHeader from './components/LocationLayoutHeader';
import LocationLayoutPlantingDialogs from './components/LocationLayoutPlantingDialogs';
import LocationLayoutTopStack from './components/LocationLayoutTopStack';
import LocationLayoutWorkspace from './components/LocationLayoutWorkspace';
import LocationOutlookTabPanel from './components/LocationOutlookTabPanel';
import LocationViewTabs from './components/LocationViewTabs';
import LocationWeatherTabPanel from './components/LocationWeatherTabPanel';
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
import { useLayoutEditor } from './hooks/useLayoutEditor';
import { useLayoutFitToView } from './hooks/useLayoutFitToView';
import { useLayoutBedDuplication } from './hooks/useLayoutBedDuplication';
import { useLayoutFullscreen } from './hooks/useLayoutFullscreen';
import { useLayoutModeController } from './hooks/useLayoutModeController';
import { useLayoutModeTransitions } from './hooks/useLayoutModeTransitions';
import { useLayoutPlantPlacement } from './hooks/useLayoutPlantPlacement';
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
  const fullscreen = useLayoutFullscreen(pageRef);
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
  const { isSaving, cancelGesture } = useInteractionGuards(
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

  useLocationLayoutShortcuts({
    cancelGesture,
    editor,
    placement,
    selectedBedId,
    onModeChange: transitions.handleModeChange,
    onRequestDeleteBed: () => bedActions.setIsDeleteOpen(true),
    onFitToView: handleFitToView,
    ...viewSurfaces.shortcuts
  });

  const hasPendingPlanting = isPlanting && placement.hasChanges;

  const workspaceActions = layoutActions.resolveWorkspaceActions({
    editor,
    placement,
    onDiscardPlanting: transitions.openDiscardPlanting
  });

  const greenhouses = useGreenhouseManagement(id, layout, editor);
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

      <LayoutAddPanel
        panel={addPanel.panel}
        locationId={id}
        greenhouseCreation={greenhouseCreation}
        onClose={addPanel.close}
        onBedCreated={bedActions.handleBedCreated}
      />

      <LocationLayoutDialogs
        selectedBedId={selectedBedId}
        selectedBedName={selectedBed?.name ?? ''}
        discardOpen={editor.dirty && editor.discardOpen}
        hasPendingChanges={(editor.dirty || hasPendingPlanting) && !isSaving}
        pendingPrompt={t(
          hasPendingPlanting
            ? 'bed.placement.unsaved_message'
            : 'bed.layout.discard_message'
        )}
        onDiscardPendingChanges={transitions.discardPendingChanges}
        onUpdated={bedActions.refreshLayout}
        onConfirmDiscard={transitions.confirmDiscardPosition}
        onCancelDiscard={transitions.cancelDiscardPosition}
        greenhouseManagement={greenhouses}
        {...bedActions.dialogProps}
      />

      <BedDuplicationDialog
        {...layoutActions.buildDuplicationDialogProps(
          bedDuplication.duplication
        )}
      />

      <LocationLayoutPlantingDialogs
        transplant={viewSurfaces.transplant}
        transitions={transitions}
        associations={associations}
      />

      <BedPdfExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        layout={layout}
        placedBeds={editor.placedBeds}
        cropsByBed={bedCrops.cropsByBed}
        effectiveNorthAngle={visibility.effectiveNorthAngle}
        activeGridLayers={visibility.activeGridLayers}
      />
    </main>
  );
}
