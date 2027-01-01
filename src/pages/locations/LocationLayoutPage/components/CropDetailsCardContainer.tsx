import type { JSX } from 'react';

import { cropArrivalSummary } from '../../../../components/beds/layout/CropDetailsCard/cropArrivalSummary';
import CropDetailsCard from '../../../../components/beds/layout/CropDetailsCard/CropDetailsCard';
import type { CropFieldLock } from '../../../../components/beds/layout/CropDetailsCard/cropFieldLock';
import {
  originBlockReason,
  seedLotBlockReason
} from '../../../../components/beds/layout/CropDetailsCard/cropDetailsBlocks';
import { usePlantSeedLots } from '../../../../shared/hooks/useSeedLots';
import { CROP_ORIGINS } from '../../../../shared/utils/cropOrigin';
import type { SelectedCropDetails } from '../hooks/cropDetails/selectedCropDetails';
import type { CropDetailsForm } from '../hooks/cropDetails/useCropDetailsForm';
import type { NameOf } from '../hooks/layoutConflictMessages';
import { useSharedLocationId } from '../hooks/sharedLocation';
import { usePlantingConfirmation } from '../hooks/usePlantingConfirmation';
import { usePlantingsToConfirm } from '../hooks/usePlantingsToConfirm';
import PlantingConfirmation from './PlantingConfirmation';

interface CropDetailsCardContainerProps {
  readonly details: SelectedCropDetails;
  readonly form: CropDetailsForm;
  readonly planLock: CropFieldLock | undefined;
  readonly hasUnsavedChanges: boolean;
  readonly nameOfBed: NameOf;
  readonly onUndo: () => void;
  readonly onClose?: () => void;
}

export default function CropDetailsCardContainer({
  details,
  form,
  planLock,
  hasUnsavedChanges,
  nameOfBed,
  onUndo,
  onClose
}: CropDetailsCardContainerProps): JSX.Element {
  const { crops, cropIds } = details;
  const isEveryoneSeedling = form.origin.value === CROP_ORIGINS.boughtSeedling;
  const hasSeedlings =
    isEveryoneSeedling ||
    (form.origin.value === null &&
      crops.some(({ details: { boughtSeedling } }) => boughtSeedling !== null));
  const removesLot =
    isEveryoneSeedling &&
    crops.some(({ details: { seedLotId } }) => seedLotId !== null);
  const blockReason = seedLotBlockReason(crops, hasSeedlings);
  const hasLotToName = !seedLotBlockReason(crops, hasSeedlings && !removesLot);
  const hasEveryCrop = crops.length === cropIds.size;
  const lotsQuery = usePlantSeedLots(
    hasEveryCrop && hasLotToName ? crops[0]?.crop.plantId : undefined,
    useSharedLocationId()
  );
  const plantings = usePlantingsToConfirm(details, form.today);
  const { confirm, isConfirming } = usePlantingConfirmation(nameOfBed);
  return (
    <CropDetailsCard
      cropCount={cropIds.size}
      status={details.status}
      error={details.error}
      onRetry={details.retry}
      arrival={cropArrivalSummary(crops, cropIds.size)}
      sowingDay={form.sowingDay}
      origin={{ ...form.origin, blockReason: originBlockReason(crops) }}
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
      planLock={planLock}
      action={
        plantings.length > 0 && (
          <PlantingConfirmation
            plantings={plantings}
            today={form.today}
            planLock={planLock}
            hasUnsavedChanges={hasUnsavedChanges}
            isConfirming={isConfirming}
            onConfirm={(confirmed) => void confirm(confirmed)}
          />
        )
      }
      onUndo={onUndo}
      onClose={onClose}
    />
  );
}
