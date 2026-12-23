import type { JSX } from 'react';

import SowingHoleBar from '../../../../components/beds/layout/SowingHoleBar';
import type { SowingHoleBarVariant } from '../../../../components/beds/layout/sowingHoleBarVariants';
import { usePlantSeedLots } from '../../../../shared/hooks/useSeedLots';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';

export interface SowingHoleBarContainerProps {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly variant: SowingHoleBarVariant;
}

export default function SowingHoleBarContainer({
  placement,
  variant
}: SowingHoleBarContainerProps): JSX.Element {
  const { holeSowing } = placement;
  const seedLotsQuery = usePlantSeedLots(placement.activePlant?.id);
  return (
    <SowingHoleBar
      variant={variant}
      plantName={placement.activePlantName ?? undefined}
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
