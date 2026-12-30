import type { JSX } from 'react';

import { cropArrivalSummary } from '../../../../components/beds/layout/CropDetailsCard/cropArrivalSummary';
import CropDetailsCard from '../../../../components/beds/layout/CropDetailsCard/CropDetailsCard';
import {
  seedLotBlockReason,
  seedlingBlockReason
} from '../../../../components/beds/layout/CropDetailsCard/cropDetailsBlocks';
import { usePlantSeedLots } from '../../../../shared/hooks/useSeedLots';
import type { SelectedCropDetails } from '../hooks/cropDetails/selectedCropDetails';
import type { CropDetailsForm } from '../hooks/cropDetails/useCropDetailsForm';
import { useSharedLocationId } from '../hooks/sharedLocation';

interface CropDetailsCardContainerProps {
  readonly details: SelectedCropDetails;
  readonly form: CropDetailsForm;
  readonly isSaving: boolean;
  readonly onClose?: () => void;
}

export default function CropDetailsCardContainer({
  details,
  form,
  isSaving,
  onClose
}: CropDetailsCardContainerProps): JSX.Element {
  const { crops, cropIds } = details;
  const { mark, removesLot } = form.seedling;
  const hasSeedlings = mark.isChecked || mark.isMixed;
  const blockReason = seedLotBlockReason(crops, hasSeedlings);
  const hasLotToName = !seedLotBlockReason(crops, hasSeedlings && !removesLot);
  const hasEveryCrop = crops.length === cropIds.size;
  const lotsQuery = usePlantSeedLots(
    hasEveryCrop && hasLotToName ? crops[0]?.crop.plantId : undefined,
    useSharedLocationId()
  );
  return (
    <CropDetailsCard
      cropCount={cropIds.size}
      status={details.status}
      error={details.error}
      onRetry={details.retry}
      arrival={cropArrivalSummary(crops, cropIds.size)}
      sowingDay={form.sowingDay}
      seedling={{ ...form.seedling, blockReason: seedlingBlockReason(crops) }}
      seedLot={{
        ...form.seedLot,
        blockReason,
        lots: lotsQuery.data,
        hasLotsError: lotsQuery.isError,
        onRetryLots: () => void lotsQuery.refetch()
      }}
      variety={form.variety}
      notes={form.notes}
      today={form.today}
      isSaving={isSaving}
      canApply={form.hasUnapplied}
      onApply={form.apply}
      onClose={onClose}
    />
  );
}
