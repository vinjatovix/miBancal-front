import type { JSX } from 'react';

import PlantPlacementPalette from '../../../../components/beds/visualizer/PlantPlacementPalette';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import { isCatalogLocked } from '../hooks/interaction/interactionView';
import PlantingColumn, { type PlantingColumnProps } from './PlantingColumn';

interface PlantingPanelContentProps extends PlantingColumnProps {
  readonly isMobile: boolean;
  readonly onDismiss: () => void;
}

export default function PlantingPanelContent({
  isMobile,
  onDismiss,
  ...column
}: PlantingPanelContentProps): JSX.Element {
  if (!isMobile) return <PlantingColumn {...column} />;

  const { placement } = column;
  const choosePlant = (plant: PlantListItem) => {
    placement.selectPalettePlant(plant);
    onDismiss();
  };

  return (
    <PlantPlacementPalette
      isOpen
      onClose={onDismiss}
      onSelectPlant={choosePlant}
      onDragPlant={placement.dragPalettePlant}
      onDragEnd={placement.endPaletteDrag}
      disabled={isCatalogLocked(placement.interaction?.state)}
      activePlacingPlantId={placement.activePlantId}
      onCancelPlacing={placement.cancelPalettePlant}
    />
  );
}
