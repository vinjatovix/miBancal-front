import type { JSX } from 'react';

import type { LayersPopoverButtonProps } from '../../../../components/beds/visualizer/LayersPopoverButton';
import { greenhouseWriteBlockedReason } from '../../../../components/beds/layout/greenhouseActionItems';
import UnplacedBedsTray from '../../../../components/beds/layout/UnplacedBedsTray';
import useMediaQuery from '../../../../shared/hooks/useMediaQuery';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { isGestureInProgress } from '../hooks/interaction/interactionView';
import { planFieldLock } from '../hooks/interaction/planFieldLock';
import { isPlanLocked } from '../hooks/interaction/planSaving';
import { sowingSurfacesFor } from '../hooks/sowingSurfaces';
import type { GreenhouseDialogOpeners } from '../hooks/useGreenhouseCanvasProps';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import {
  CONTEXT_PANEL_VARIANTS,
  type ContextPanelVariant
} from './contextPanelVariants';
import type { CropDetailsView } from '../hooks/cropDetails/cropDetailsView';
import CropDetailsCardContainer from './CropDetailsCardContainer';
import LayoutContextPanel from './LayoutContextPanel';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import type { TouchPlan } from '../hooks/touch/useTouchPlan';
import PlantingColumn from './PlantingColumn';
import TouchSheetPanel from './TouchSheetPanel';

export interface LocationLayoutContextPanelProps {
  readonly isPlanting: boolean;
  readonly isPosition: boolean;
  readonly selectedBed?: ResolvedBed;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly isMobile?: boolean;
  readonly onPlaceGreenhouse?: (id: string) => void;
  readonly greenhouseDialogs?: GreenhouseDialogOpeners;
  readonly viewSurfaces?: LayoutViewSurfaces;
  readonly cropDetails?: CropDetailsView;
  readonly touch?: TouchPlan | null;
  readonly layersProps?: LayersPopoverButtonProps;
}

export default function LocationLayoutContextPanel({
  isPlanting,
  isPosition,
  selectedBed,
  editor,
  placement,
  isMobile = false,
  onPlaceGreenhouse,
  greenhouseDialogs,
  viewSurfaces,
  cropDetails,
  touch = null,
  layersProps
}: LocationLayoutContextPanelProps): JSX.Element | null {
  const isLandscape = useMediaQuery('(orientation: landscape)');
  const isMobileSheet = isMobile && !isLandscape;
  const isLocked = isPlanLocked(placement.interaction?.state);
  const isGestureActive = isGestureInProgress(placement.interaction?.state);
  const surfaces = sowingSurfacesFor({ editor, placement, selectedBed });

  let panelVariant: ContextPanelVariant = CONTEXT_PANEL_VARIANTS.none;
  let panelContent: JSX.Element | null = null;

  const detailsPanel = cropDetails?.panel;
  const showsDetails = isPlanting && Boolean(detailsPanel?.isOpen);
  if (touch && viewSurfaces && layersProps && !showsDetails) {
    return (
      <TouchSheetPanel
        touch={touch}
        editor={editor}
        placement={placement}
        viewSurfaces={viewSurfaces}
        greenhouseDialogs={greenhouseDialogs}
        layersProps={layersProps}
      />
    );
  }

  if (showsDetails && cropDetails && detailsPanel) {
    panelVariant = CONTEXT_PANEL_VARIANTS.cropDetails;
    panelContent = (
      <CropDetailsCardContainer
        details={placement.cropDetails}
        form={cropDetails.form}
        planLock={planFieldLock(placement.interaction?.state)}
        hasUnsavedChanges={placement.hasChanges}
        nameOfBed={editor.nameOf}
        onUndo={placement.undo}
        onClose={detailsPanel.close}
      />
    );
  } else if (isPlanting) {
    panelVariant = CONTEXT_PANEL_VARIANTS.palette;
    panelContent = (
      <PlantingColumn
        surfaces={surfaces}
        placement={placement}
        viewSurfaces={viewSurfaces}
        cropDetails={cropDetails}
        nameOfBed={editor.nameOf}
      />
    );
  } else if (
    editor.unplacedBeds.length > 0 ||
    editor.unplacedGreenhouses.length > 0
  ) {
    panelVariant = CONTEXT_PANEL_VARIANTS.tray;
    panelContent = (
      <UnplacedBedsTray
        beds={editor.unplacedBeds}
        unplacedGreenhouses={editor.unplacedGreenhouses}
        mode={editor.mode}
        onPlace={editor.placeBed}
        onPlaceGreenhouse={onPlaceGreenhouse ?? editor.greenhouse.place}
        onEditGreenhouse={greenhouseDialogs?.openEdit}
        onDeleteGreenhouse={greenhouseDialogs?.openDelete}
        greenhouseWriteDisabledReason={greenhouseWriteBlockedReason(
          editor.dirty,
          isLocked
        )}
        selectedId={editor.selectedId}
      />
    );
  }

  return (
    <LayoutContextPanel
      open={panelVariant !== CONTEXT_PANEL_VARIANTS.none}
      variant={panelVariant}
      isMobileSheet={isMobileSheet}
      closesOnEscape={isMobile && !isGestureActive}
      onRequestClose={() => {
        if (detailsPanel?.isOpen) detailsPanel.close();
        else if (isPlanting) placement.cancelPalettePlant();
        else if (isPosition && selectedBed) editor.deselectBed();
      }}
    >
      {panelContent}
    </LayoutContextPanel>
  );
}
