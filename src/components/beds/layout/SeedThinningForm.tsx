import type { JSX } from 'react';

import { t } from '../../../i18n/core/t';
import { ConfirmModal } from '../../../shared/components/Modal/ConfirmModal';
import RadioField from '../../../shared/components/RadioField/RadioField';
import { CROP_END_REASONS } from '../../../types/PlantInstance/PlantInstance';
import type {
  ConfirmedCropRemoval,
  SeedThinning
} from '../../../types/PlantInstance/plantPlacementTypes';
import CropEndDayField from './CropEndDayField';
import type { SeedThinningPlan } from './cropRetirementPlan';
import { useRemovalForm } from './hooks/useRemovalForm';

export interface SeedThinningFormProps {
  readonly plan: SeedThinningPlan;
  readonly onConfirm: (removal: ConfirmedCropRemoval) => void;
  readonly onCancel: () => void;
}

export default function SeedThinningForm({
  plan,
  onConfirm,
  onCancel
}: SeedThinningFormProps): JSX.Element {
  const { reasonField, dayField, confirm } = useRemovalForm<
    SeedThinning['reason']
  >({ limits: plan, proposedReason: null, onConfirm });
  const [seed] = plan.toRemove;

  return (
    <ConfirmModal
      isOpen
      variant="warning"
      title={t('bed.layout.thin_title', { name: seed.commonName })}
      warningText={t('bed.layout.thin_warning')}
      describedByWarning
      confirmText={t('bed.layout.thin_confirm')}
      cancelText={t('bed.layout.retire_cancel')}
      onConfirm={confirm}
      onCancel={onCancel}
    >
      <div className="crop-retirement-dialog__form">
        <RadioField
          label={t('bed.layout.thin_reason_legend')}
          options={[
            {
              value: CROP_END_REASONS.thinned,
              label: t('bed.layout.thin_reason_surplus'),
              hint: plan.canThin
                ? undefined
                : t('bed.layout.thin_blocked_future'),
              disabled: !plan.canThin
            },
            {
              value: CROP_END_REASONS.notGerminated,
              label: t('bed.layout.thin_reason_not_germinated')
            }
          ]}
          direction="column"
          {...reasonField}
        />
        {reasonField.value === CROP_END_REASONS.thinned && (
          <CropEndDayField
            label={t('bed.layout.thin_day_label')}
            {...dayField}
          />
        )}
      </div>
    </ConfirmModal>
  );
}
