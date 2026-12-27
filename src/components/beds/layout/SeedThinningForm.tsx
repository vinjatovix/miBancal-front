import { useRef, useState, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import { ConfirmModal } from '../../../shared/components/Modal/ConfirmModal';
import type { SeedThinning } from '../../../types/PlantInstance/plantPlacementTypes';
import CropReasonField from './CropReasonField';
import type { SeedThinningPlan } from './cropRetirementPlan';

export interface SeedThinningFormProps {
  readonly plan: SeedThinningPlan;
  readonly onConfirm: (thinning: SeedThinning) => void;
  readonly onCancel: () => void;
}

export default function SeedThinningForm({
  plan,
  onConfirm,
  onCancel
}: SeedThinningFormProps): JSX.Element {
  const [reason, setReason] = useState<SeedThinning['reason'] | null>(null);
  const [hasError, setHasError] = useState(false);
  const firstRadioRef = useRef<HTMLInputElement>(null);
  const [seed] = plan.toRemove;

  const confirm = () => {
    if (reason !== null) {
      onConfirm({ reason });
      return;
    }
    setHasError(true);
    firstRadioRef.current?.focus();
  };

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
        <CropReasonField
          legend={t('bed.layout.thin_reason_legend')}
          options={[
            { value: 'thinned', label: t('bed.layout.thin_reason_surplus') },
            {
              value: 'not_germinated',
              label: t('bed.layout.thin_reason_not_germinated')
            }
          ]}
          reason={reason}
          hasError={hasError}
          firstRadioRef={firstRadioRef}
          onChange={(next) => {
            setReason(next);
            setHasError(false);
          }}
        />
      </div>
    </ConfirmModal>
  );
}
