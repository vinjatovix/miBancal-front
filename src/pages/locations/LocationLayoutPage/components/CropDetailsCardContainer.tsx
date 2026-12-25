import type { JSX } from 'react';

import CropDetailsCard from '../../../../components/beds/layout/CropDetailsCard/CropDetailsCard';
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
  return (
    <CropDetailsCard
      cropCount={details.cropIds.size}
      status={details.status}
      error={details.error}
      onRetry={details.retry}
      sowingDay={form.sowingDay}
      today={form.today}
      isSaving={isSaving}
      canApply={form.hasUnapplied}
      onApply={form.apply}
      onClose={onClose}
    />
  );
}
