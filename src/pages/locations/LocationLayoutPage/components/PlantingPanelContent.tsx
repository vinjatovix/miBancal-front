import type { JSX } from 'react';

import PlantPlacementPalette from '../../../../components/beds/visualizer/PlantPlacementPalette';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import {
  isCatalogLocked,
  isGestureInProgress
} from '../hooks/interaction/interactionView';
import { planFieldLock } from '../hooks/interaction/planFieldLock';
import type { SowingSurfaces } from '../hooks/sowingSurfaces';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import type { CropDetailsView } from '../hooks/cropDetails/cropDetailsView';
import CropDetailsCardContainer from './CropDetailsCardContainer';
import SowingColumnSurfaces from './SowingColumnSurfaces';

interface PlantingPanelContentProps {
  readonly surfaces: SowingSurfaces;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly viewSurfaces?: LayoutViewSurfaces;
  readonly cropDetails?: CropDetailsView;
  readonly isMobile: boolean;
  readonly onDismiss: () => void;
}

export default function PlantingPanelContent({
  surfaces,
  placement,
  viewSurfaces,
  cropDetails,
  isMobile,
  onDismiss
}: PlantingPanelContentProps): JSX.Element {
  const isGestureActive = isGestureInProgress(placement.interaction?.state);
  const choosePlant = (plant: PlantListItem | null) => {
    placement.selectPalettePlant(plant);
    if (isMobile) onDismiss();
  };

  return (
    <>
      {!isMobile && (
        <SowingColumnSurfaces
          surfaces={surfaces}
          placement={placement}
          viewSurfaces={viewSurfaces}
        />
      )}
      {!isMobile && cropDetails && placement.cropDetails.cropIds.size > 0 && (
        <CropDetailsCardContainer
          details={placement.cropDetails}
          form={cropDetails.form}
          planLock={planFieldLock(placement.interaction?.state)}
          onUndo={placement.undo}
        />
      )}
      <PlantPlacementPalette
        isOpen
        onClose={isMobile ? onDismiss : undefined}
        onSelectPlant={choosePlant}
        onDragPlant={placement.dragPalettePlant}
        onDragEnd={placement.endPaletteDrag}
        disabled={isCatalogLocked(placement.interaction?.state)}
        activePlacingPlantId={placement.activePlantId}
        onCancelPlacing={placement.cancelPalettePlant}
        onSearchEscape={
          isMobile || isGestureActive ? undefined : placement.cancelPalettePlant
        }
      />
    </>
  );
}
