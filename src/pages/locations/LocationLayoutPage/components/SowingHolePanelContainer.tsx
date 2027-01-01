import type { JSX } from 'react';

import SowingHolePanel from '../../../../components/beds/layout/SowingHolePanel';
import { isLivingGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import { isHoleCardLocked } from '../hooks/interaction/interactionView';
import type { ActiveHoleSelection } from '../../../../shared/utils/sowingHole/holeSelection';
import type { LayoutTransplant } from '../hooks/useLayoutTransplant';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';

type Placement = ReturnType<typeof useLayoutPlantPlacement>;

export interface SowingHolePanelContainerProps {
  readonly placement: Placement;
  readonly hole?: ActiveHoleSelection | null;
  readonly transplant?: LayoutTransplant;
}

function remainingHoleCropIds(
  placement: Placement,
  seedId: string
): Set<string> {
  return new Set(
    (placement.holeSelection?.crops ?? [])
      .filter((crop) => crop.id !== seedId)
      .map((crop) => crop.id)
  );
}

function removeSeed(placement: Placement, seedId: string): void {
  if (!placement.holeSelection) return;
  placement.removeSeed(seedId, remainingHoleCropIds(placement, seedId));
}

function thinSeed(placement: Placement, seedId: string): void {
  const crop = placement.holeSelection?.crops.find((c) => c.id === seedId);
  if (!crop) return;
  placement.retirement.openThinning(
    crop,
    remainingHoleCropIds(placement, seedId)
  );
}

export default function SowingHolePanelContainer({
  placement,
  hole = placement.holeSelection,
  transplant
}: SowingHolePanelContainerProps): JSX.Element {
  const { selectedCrops } = placement;
  return (
    <SowingHolePanel
      count={hole?.crops.length}
      seedLotId={hole ? hole.crops[0]?.seedLotId : selectedCrops[0]?.seedLotId}
      seeds={hole?.crops.map((crop, index) => ({
        id: crop.id,
        number: index + 1,
        isSaved: !crop.isNew,
        isLiving: isLivingGrowthStatus(crop.growthStatus)
      }))}
      onRemoveSeed={(seedId) => removeSeed(placement, seedId)}
      onThinSeed={(seedId) => thinSeed(placement, seedId)}
      markedSeedIds={transplant?.markedSeedIds}
      onToggleSeed={transplant?.toggleSeed}
      disabled={isHoleCardLocked(placement.interaction?.state)}
    />
  );
}
