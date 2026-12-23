import type { JSX } from 'react';

import SowingHolePanel from '../../../../components/beds/layout/SowingHolePanel';
import { isLivingGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import { isHoleCardLocked } from '../hooks/interaction/interactionView';
import type { LayoutTransplant } from '../hooks/useLayoutTransplant';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';

type Placement = ReturnType<typeof useLayoutPlantPlacement>;

export interface SowingHolePanelContainerProps {
  readonly placement: Placement;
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
  const remaining = remainingHoleCropIds(placement, seedId);
  placement.removeCrops([seedId]);
  placement.selectCropIds(remaining);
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
  transplant
}: SowingHolePanelContainerProps): JSX.Element {
  const { holeSelection, selectedCrops } = placement;
  return (
    <SowingHolePanel
      count={holeSelection?.crops.length}
      seedLotId={
        holeSelection
          ? holeSelection.crops[0]?.seedLotId
          : selectedCrops[0]?.seedLotId
      }
      seeds={holeSelection?.crops.map((crop, index) => ({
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
