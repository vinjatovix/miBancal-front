import type { JSX } from 'react';

import SowingHoleBar from '../../../../components/beds/layout/SowingHoleBar';
import {
  SOWING_HOLE_BAR_VARIANTS,
  type SowingHoleBarVariant
} from '../../../../components/beds/layout/sowingHoleBarVariants';
import { usePlantSeedLots } from '../../../../shared/hooks/useSeedLots';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import SowingDayField from './SowingDayField';
import { useSharedLocationId } from '../hooks/sharedLocation';

export interface SowingHoleBarContainerProps {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly variant: SowingHoleBarVariant;
}

export default function SowingHoleBarContainer({
  placement,
  variant
}: SowingHoleBarContainerProps): JSX.Element {
  const { holeSowing } = placement;
  const seedLotsQuery = usePlantSeedLots(
    placement.activePlant?.id,
    useSharedLocationId()
  );
  return (
    <SowingHoleBar
      variant={variant}
      dayField={
        variant === SOWING_HOLE_BAR_VARIANTS.bar && (
          <SowingDayField day={placement.sowingDay} />
        )
      }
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
