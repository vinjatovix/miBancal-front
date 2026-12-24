import { useMemo, type JSX } from 'react';

import UnplacedCropsPanel, {
  type UnplacedCropsPanelGroup
} from '../../../../components/beds/layout/UnplacedCropsPanel';
import { isCropSelectLocked } from '../hooks/interaction/interactionView';
import { INTERACTION_EVENTS } from '../hooks/interaction/layoutInteractionTypes';
import { withoutIds } from '../hooks/interaction/sowingWork';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';

export interface UnplacedCropsPanelContainerProps {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly surfaces: LayoutViewSurfaces;
}

export default function UnplacedCropsPanelContainer({
  placement,
  surfaces
}: UnplacedCropsPanelContainerProps): JSX.Element | null {
  const { effectiveUnplacedByBed, interaction } = placement;
  const groups = useMemo(
    (): readonly UnplacedCropsPanelGroup[] =>
      surfaces.beds.map((bed) => ({
        bedId: bed.id,
        bedName: bed.name,
        crops: (effectiveUnplacedByBed.get(bed.id) ?? []).map((crop) => ({
          id: crop.id,
          plantName: crop.commonName
        }))
      })),
    [surfaces.beds, effectiveUnplacedByBed]
  );

  const { selectedCropIds } = placement;
  const toggle = (bedId: string, cropIds: readonly string[]): void => {
    if (cropIds.every((id) => selectedCropIds.has(id))) {
      placement.selectCropIds(withoutIds(selectedCropIds, new Set(cropIds)));
      return;
    }
    interaction.dispatch({
      type: INTERACTION_EVENTS.unplacedCropsMarked,
      bedId,
      cropIds,
      unplacedInBed: new Set(
        effectiveUnplacedByBed.get(bedId)?.map(({ id }) => id)
      )
    });
  };

  return (
    <UnplacedCropsPanel
      groups={groups}
      selectedIds={selectedCropIds}
      onToggle={toggle}
      selectDisabled={isCropSelectLocked(interaction.state)}
      showsHint={surfaces.unplacedStroke.isActive}
    />
  );
}
