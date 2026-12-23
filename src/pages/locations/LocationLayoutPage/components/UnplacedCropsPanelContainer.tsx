import { useMemo, type JSX } from 'react';

import UnplacedCropsPanel, {
  type UnplacedCropsPanelGroup
} from '../../../../components/beds/layout/UnplacedCropsPanel';
import { PLANTING_TOOLS } from '../../../../types/PlantInstance/brushSelectionTypes';
import {
  isCropSelectLocked,
  isPlacingLocked
} from '../hooks/interaction/interactionView';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';

export interface UnplacedCropsPanelContainerProps {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly surfaces: LayoutViewSurfaces;
  readonly placeDisabled?: boolean;
}

export default function UnplacedCropsPanelContainer({
  placement,
  surfaces,
  placeDisabled = surfaces.transplant.isPlacing ||
    isPlacingLocked(placement.interaction?.state)
}: UnplacedCropsPanelContainerProps): JSX.Element | null {
  const { effectiveUnplacedByBed } = placement;
  const groups = useMemo(
    (): readonly UnplacedCropsPanelGroup[] =>
      surfaces.beds.map((bed) => ({
        bedId: bed.id,
        bedName: bed.name,
        crops: (effectiveUnplacedByBed.get(bed.id) ?? []).map((crop) => ({
          id: crop.id,
          plantName: crop.commonName,
          status: crop.growthStatus
        }))
      })),
    [surfaces.beds, effectiveUnplacedByBed]
  );

  const select = (cropId: string): void => {
    placement.setToolMode(PLANTING_TOOLS.select);
    placement.toggleCropSelection(cropId);
  };

  const togglePlacement = (cropId: string): void => {
    if (surfaces.unplaced.activeCropId === cropId) surfaces.unplaced.cancel();
    else surfaces.unplaced.start(cropId);
  };

  return (
    <UnplacedCropsPanel
      groups={groups}
      selectedIds={placement.selectedCropIds}
      onSelect={select}
      onPlace={togglePlacement}
      placingCropId={surfaces.unplaced.activeCropId}
      placeDisabled={placeDisabled}
      selectDisabled={isCropSelectLocked(placement.interaction?.state)}
    />
  );
}
