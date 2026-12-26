import type { JSX } from 'react';

import CropDetailsCard from '../../../../components/beds/layout/CropDetailsCard/CropDetailsCard';
import { seedLotBlockReason } from '../../../../components/beds/layout/CropDetailsCard/cropDetailsBlocks';
import { usePlantSeedLots } from '../../../../shared/hooks/useSeedLots';
import type { SelectedCropDetails } from '../hooks/cropDetails/selectedCropDetails';
import type { CropDetailsForm } from '../hooks/cropDetails/useCropDetailsForm';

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
  const blockReason = seedLotBlockReason(crops);
  const hasEveryCrop = crops.length === cropIds.size;
  const lotsQuery = usePlantSeedLots(
    hasEveryCrop && !blockReason ? crops[0]?.crop.plantId : undefined
  );
  return (
    <CropDetailsCard
      cropCount={cropIds.size}
      status={details.status}
      error={details.error}
      onRetry={details.retry}
      sowingDay={form.sowingDay}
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
