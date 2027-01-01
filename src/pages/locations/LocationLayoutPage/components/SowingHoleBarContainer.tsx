import type { JSX } from 'react';

import SowingHoleBar from '../../../../components/beds/layout/SowingHoleBar';
import { usePlantSeedLots } from '../../../../shared/hooks/useSeedLots';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import { useSharedLocationId } from '../hooks/sharedLocation';

export interface SowingHoleBarContainerProps {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
}

export default function SowingHoleBarContainer({
  placement
}: SowingHoleBarContainerProps): JSX.Element {
  const { holeSowing } = placement;
  const seedLotsQuery = usePlantSeedLots(
    placement.activePlant?.id,
    useSharedLocationId()
  );
  return (
    <SowingHoleBar
      seedsText={holeSowing.seedsText}
      onSeedsTextChange={holeSowing.setSeedsText}
      isValid={holeSowing.isValid}
      isLoading={holeSowing.isLoading}
      seedLotId={holeSowing.seedLotId}
      onSeedLotChange={holeSowing.setSeedLotId}
      seedLots={seedLotsQuery.data}
      isSeedLotsLoading={seedLotsQuery.isLoading}
      isSeedLotsError={seedLotsQuery.isError}
      onRetrySeedLots={() => void seedLotsQuery.refetch()}
    />
  );
}
