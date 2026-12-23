import type { JSX } from 'react';

import BedCompassHud from '../../../../components/beds/layout/BedCompassHud';
import LayoutFloatingToolDock from '../../../../components/beds/layout/LayoutFloatingToolDock';
import LayoutSaveBar from '../../../../components/beds/layout/LayoutSaveBar';
import LayoutScaleBar from '../../../../components/beds/layout/LayoutScaleBar';
import LocationLayoutCanvas from '../../../../components/beds/layout/LocationLayoutCanvas';
import { LAYOUT_MODES } from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayersPopoverButtonProps } from '../../../../components/beds/visualizer/LayersPopoverButton';
import type { BedViewportState } from '../../../../components/beds/visualizer/hooks/useBedViewport';
import { t } from '../../../../i18n/core/t';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import { PLANTING_TOOLS } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  ASSOCIATION_FILTER_MODES,
  type ActiveAssociationLink,
  type AssociationFilterMode
} from '../../../../components/beds/associations/types/cropAssociationTypes';
import {
  useGreenhouseCanvasProps,
  type GreenhouseDialogOpeners
} from '../hooks/useGreenhouseCanvasProps';
import {
  areAssociationLinesTransparent,
  isGestureInProgress,
  resolveItemDrag
} from '../hooks/interaction/interactionView';
import type { LayoutInteraction } from '../hooks/interaction/useLayoutInteraction';
import { useLayoutCanvasGestures } from '../hooks/useLayoutCanvasGestures';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { useLayoutVisibilityControls } from '../hooks/useLayoutVisibilityControls';
import type { useLocationBedActions } from '../hooks/useLocationBedActions';

export interface LocationLayoutWorkspaceProps {
  readonly interaction?: LayoutInteraction;
  readonly editor: LayoutEditor;
  readonly viewport: BedViewportState;
  readonly visibility: ReturnType<typeof useLayoutVisibilityControls>;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly bedActions: ReturnType<typeof useLocationBedActions>;
  readonly layout: LocationLayoutResponse;
  readonly cropsByBed:
    ReadonlyMap<string, readonly CropPlacementItem[]> | undefined;
  readonly selectedBedId: string | null;
  readonly associationLinks?: readonly ActiveAssociationLink[];
  readonly associationFilterMode?: AssociationFilterMode;
  readonly showAssociations?: boolean;
  readonly onSelectAssociationLink?: (link: ActiveAssociationLink) => void;
  readonly onInspectCrop?: (cropId: string) => void;
  readonly onViewBedAnomalies?: () => void;
  readonly onDuplicateBed?: () => void;
  readonly duplicateDisabledReason?: string;
  readonly duplicating?: boolean;
  readonly isMobile?: boolean;
  readonly dirty?: boolean;
  readonly saving?: boolean;
  readonly onSave?: () => void;
  readonly onDiscard?: () => void;
  readonly canUndo?: boolean;
  readonly onUndo?: () => void;
  readonly canRedo?: boolean;
  readonly onRedo?: () => void;
  readonly onFitToView: () => void;
  readonly isFullscreen: boolean;
  readonly onToggleFullscreen: () => void;
  readonly layersProps: LayersPopoverButtonProps;
  readonly greenhouseDialogs?: GreenhouseDialogOpeners;
  readonly viewSurfaces?: LayoutViewSurfaces;
}

export default function LocationLayoutWorkspace({
  interaction,
  editor,
  viewport,
  visibility,
  placement,
  bedActions,
  layout,
  cropsByBed,
  selectedBedId,
  associationLinks = [],
  associationFilterMode = ASSOCIATION_FILTER_MODES.all,
  showAssociations = true,
  onSelectAssociationLink,
  onInspectCrop,
  onViewBedAnomalies,
  onDuplicateBed,
  duplicateDisabledReason,
  duplicating = false,
  isMobile = false,
  dirty = false,
  saving = false,
  onSave,
  onDiscard,
  canUndo = false,
  onUndo,
  canRedo = false,
  onRedo,
  onFitToView,
  isFullscreen,
  onToggleFullscreen,
  layersProps,
  greenhouseDialogs,
  viewSurfaces
}: LocationLayoutWorkspaceProps): JSX.Element {
  const isPosition = editor.mode === LAYOUT_MODES.position;
  const isRead = editor.mode === LAYOUT_MODES.read;
  const greenhouseCanvas = useGreenhouseCanvasProps(editor, greenhouseDialogs);
  const { isTransplantPlacing, ...gestureOverrides } = useLayoutCanvasGestures(
    viewSurfaces,
    cropsByBed,
    placement.cursor.clear,
    interaction?.state
  );

  const isGestureActive =
    interaction !== undefined && isGestureInProgress(interaction.state);
  const isPlacingCrops = areAssociationLinesTransparent(interaction?.state);

  return (
    <>
      <div className="location-layout-page__canvas">
        <LayoutFloatingToolDock
          className={
            isMobile && !isRead
              ? 'layout-floating-tool-dock--stacked'
              : undefined
          }
          onZoomIn={viewport.zoomIn}
          onZoomOut={viewport.zoomOut}
          onFitToScreen={onFitToView}
          canUndo={canUndo && !isTransplantPlacing}
          onUndo={onUndo ?? (() => undefined)}
          canRedo={canRedo && !isTransplantPlacing}
          onRedo={onRedo ?? (() => undefined)}
          isFullscreen={isFullscreen}
          onToggleFullscreen={onToggleFullscreen}
          layersProps={layersProps}
        />
        <LocationLayoutCanvas
          beds={editor.placedBeds}
          greenhouses={editor.placedGreenhouses}
          selectedGreenhouseId={editor.selectedGreenhouseId}
          conflictingGreenhouseIds={editor.conflictingGreenhouseIds}
          {...greenhouseCanvas}
          greenhouseHandlers={{
            ...greenhouseCanvas.greenhouseHandlers,
            onRotate: isGestureActive
              ? undefined
              : greenhouseCanvas.greenhouseHandlers.onRotate
          }}
          overlappingBedIds={editor.overlappingBedIds}
          viewBox={editor.viewBox}
          label={t('bed.layout.canvas_label', {
            name: layout.location.name
          })}
          mode={editor.mode}
          selectedId={editor.selectedId}
          isMobile={isMobile}
          viewport={viewport}
          gridLayers={isPosition ? null : visibility.activeGridLayers}
          showNames={visibility.showBedNames}
          showDimensions={visibility.showDimensions}
          northAngle={visibility.effectiveNorthAngle}
          showCardinalOrientation={visibility.showCardinalOrientation}
          floorWidth={layout.location.width}
          floorHeight={layout.location.height}
          showPlants={visibility.showPlants}
          associationLinks={associationLinks}
          associationFilterMode={associationFilterMode}
          showAssociations={showAssociations}
          onSelectAssociationLink={onSelectAssociationLink}
          onInspectCrop={onInspectCrop}
          placementPreview={placement.preview}
          selectedCropId={placement.selectedCropId}
          selectedCropIds={placement.selectedCropIds}
          toolMode={placement.toolMode}
          isSowing={
            placement.activePlantId !== null &&
            placement.toolMode !== PLANTING_TOOLS.select
          }
          isPlacingCrops={isPlacingCrops}
          brushDirectrix={placement.brush.directrix}
          brushCandidates={placement.brush.candidates}
          isBrushDrawing={placement.brush.isDrawing}
          brushBedId={placement.brush.strokeBedId}
          boundingBox={placement.marquee.boundingBox}
          boundingBoxBedId={placement.marquee.boundingBoxBedId ?? selectedBedId}
          marqueeBox={placement.marquee.marqueeBox}
          marqueeBedId={placement.marquee.marqueeBedId}
          groupMovePreview={placement.marquee.groupMovePreview}
          onSelectBed={editor.selectBed}
          onDeselect={bedActions.handleDeselectBed}
          itemDrag={resolveItemDrag(interaction?.state)}
          onBedMove={editor.moveBed}
          onBedDragStart={editor.beginBedDrag}
          onBedDragMove={editor.moveBedDrag}
          onBedDragEnd={editor.endBedDrag}
          onBedRotate={editor.rotateBedBy}
          areBedKeysLocked={isGestureActive}
          onPlacementDragOver={placement.updateDropPreview}
          onPlacementDragLeave={placement.clearPreview}
          onPlacementDrop={placement.dropPlant}
          onCropSelect={placement.selectCrop}
          onCropClick={placement.marquee.handleCropClick}
          onCropDragStart={placement.beginCropDrag}
          onCropDragMove={placement.moveCropDrag}
          onCropDragEnd={placement.endCropDrag}
          onBrushPointerDown={placement.brush.handlePointerDown}
          onBrushPointerMove={placement.brush.handlePointerMove}
          onBrushPointerUp={placement.brush.handlePointerUp}
          onBrushPointerCancel={placement.brush.cancelStroke}
          onMarqueePointerDown={placement.marquee.handlePointerDown}
          onMarqueePointerMove={placement.marquee.handlePointerMove}
          onMarqueePointerUp={placement.marquee.handlePointerUp}
          onBedUnplace={editor.unplaceSelected}
          onBedEdit={() => bedActions.setIsEditOpen(true)}
          onBedDelete={() => bedActions.setIsDeleteOpen(true)}
          onBedViewAnomalies={onViewBedAnomalies}
          onBedDuplicate={onDuplicateBed}
          bedDuplicateDisabledReason={duplicateDisabledReason}
          bedActionsDisabled={duplicating}
          unplacedCountByBed={
            isRead ? viewSurfaces?.unplacedCountByBed : undefined
          }
          cursorPreview={placement.cursor.preview}
          onPointerHover={placement.cursor.hoverAt}
          {...gestureOverrides}
        />
        <LayoutScaleBar viewBox={editor.viewBox} zoom={viewport.zoom} />
        <div className="location-layout-page__hud">
          <BedCompassHud
            locationName={layout.location.name}
            northAngle={visibility.effectiveNorthAngle}
            bedAzimuth={visibility.bedAzimuth}
            mode={isPosition ? LAYOUT_MODES.position : LAYOUT_MODES.read}
            isBedRotating={visibility.isBedRotating}
            onBedRotationStart={visibility.handleBedRotationStart}
            onBedRotationEnd={visibility.handleBedRotationEnd}
            onBedRotationChange={visibility.handleBedRotationChange}
            onNorthAngleChange={visibility.setCalibratedNorth}
            onSaveNorthAngle={visibility.handleSaveNorth}
            isSavingNorth={visibility.isSavingNorth}
          />
        </div>
      </div>
      {isMobile && !isRead && (
        <div className="location-layout-page__mobile-actions">
          <LayoutSaveBar
            dirty={dirty}
            saving={saving}
            onSave={onSave ?? (() => undefined)}
            onDiscard={onDiscard ?? (() => undefined)}
          />
        </div>
      )}
    </>
  );
}
