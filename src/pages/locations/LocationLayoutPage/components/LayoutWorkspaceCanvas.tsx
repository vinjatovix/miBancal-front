import type { JSX } from 'react';

import {
  ASSOCIATION_FILTER_MODES,
  type ActiveAssociationLink,
  type AssociationFilterMode
} from '../../../../components/beds/associations/types/cropAssociationTypes';
import LocationLayoutCanvas from '../../../../components/beds/layout/LocationLayoutCanvas';
import { LAYOUT_MODES } from '../../../../components/beds/layout/utils/layoutTypes';
import type { BedViewportState } from '../../../../components/beds/visualizer/hooks/useBedViewport';
import type { PlantMarks } from '../../../../components/beds/layout/utils/plantMarks';
import { t } from '../../../../i18n/core/t';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  areAssociationLinesTransparent,
  isGestureInProgress,
  resolveItemDrag
} from '../hooks/interaction/interactionView';
import { isPlanLocked } from '../hooks/interaction/planSaving';
import type { LayoutInteraction } from '../hooks/interaction/useLayoutInteraction';
import {
  useGreenhouseCanvasProps,
  type GreenhouseDialogOpeners
} from '../hooks/useGreenhouseCanvasProps';
import { useLayoutCanvasGestures } from '../hooks/useLayoutCanvasGestures';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import type { useLayoutVisibilityControls } from '../hooks/useLayoutVisibilityControls';
import type { useLocationBedActions } from '../hooks/useLocationBedActions';

export interface LayoutWorkspaceCanvasProps {
  readonly interaction?: LayoutInteraction;
  readonly editor: LayoutEditor;
  readonly viewport: BedViewportState;
  readonly visibility: ReturnType<typeof useLayoutVisibilityControls>;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly bedActions: ReturnType<typeof useLocationBedActions>;
  readonly layout: LocationLayoutResponse;
  readonly cropsByBed:
    ReadonlyMap<string, readonly CropPlacementItem[]> | undefined;
  readonly plantMarks?: PlantMarks;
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
  readonly greenhouseDialogs?: GreenhouseDialogOpeners;
  readonly viewSurfaces?: LayoutViewSurfaces;
  readonly onGestureCancel?: () => void;
}

export default function LayoutWorkspaceCanvas({
  interaction,
  editor,
  viewport,
  visibility,
  placement,
  bedActions,
  layout,
  cropsByBed,
  plantMarks,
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
  greenhouseDialogs,
  viewSurfaces,
  onGestureCancel
}: LayoutWorkspaceCanvasProps): JSX.Element {
  const isViewOnly = isPlanLocked(interaction?.state);
  const isPosition = editor.mode === LAYOUT_MODES.position;
  const isRead = editor.mode === LAYOUT_MODES.read;
  const greenhouseCanvas = useGreenhouseCanvasProps(
    editor,
    isViewOnly,
    greenhouseDialogs
  );
  const gestureOverrides = useLayoutCanvasGestures(
    viewSurfaces,
    cropsByBed,
    placement.cursor.clear,
    interaction?.state
  );
  const isGestureActive =
    interaction !== undefined && isGestureInProgress(interaction.state);
  const isPlacingCrops =
    areAssociationLinesTransparent(interaction?.state) ||
    viewSurfaces?.unplacedStroke.isActive;

  return (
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
      plantMarks={plantMarks}
      associationLinks={associationLinks}
      associationFilterMode={associationFilterMode}
      showAssociations={showAssociations}
      onSelectAssociationLink={onSelectAssociationLink}
      onInspectCrop={onInspectCrop}
      placementPreview={placement.preview}
      selectedCropId={placement.selectedCropId}
      selectedCropIds={placement.selectedCropIds}
      toolMode={placement.toolMode}
      isPlacingCrops={isPlacingCrops}
      brushDirectrix={placement.brush.directrix}
      brushCandidates={placement.brush.candidates}
      isBrushDrawing={placement.brush.isDrawing}
      brushBedId={placement.brush.strokeBedId}
      selectionBox={placement.marquee.selectionBox}
      selectionBedId={placement.marquee.selectionBedId}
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
      isGestureActive={isGestureActive}
      onPlacementDragOver={placement.updateDropPreview}
      onPlacementDragLeave={placement.clearPreview}
      onPlacementDrop={placement.dropPlant}
      onCropSelect={placement.selectCrop}
      onCropClick={placement.marquee.handleCropClick}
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
      unplacedCountByBed={isRead ? viewSurfaces?.unplacedCountByBed : undefined}
      cursorPreview={placement.cursor.preview}
      onPointerHover={placement.cursor.hoverAt}
      isViewOnly={isViewOnly}
      onGestureCancel={onGestureCancel}
      {...gestureOverrides}
    />
  );
}
