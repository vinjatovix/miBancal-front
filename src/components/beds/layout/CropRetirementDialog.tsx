import type { JSX } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { tValue } from '../../../i18n/core/tValue';
import { ConfirmModal } from '../../../shared/components/Modal/ConfirmModal';
import RadioField, {
  type RadioOption
} from '../../../shared/components/RadioField/RadioField';
import { CROP_END_REASONS } from '../../../types/PlantInstance/PlantInstance';
import type { ConfirmedCropRemoval } from '../../../types/PlantInstance/plantPlacementTypes';
import CropEndDayField from './CropEndDayField';
import {
  CROP_REMOVAL_PLANS,
  type CropRemovalPlan,
  type CropRetirementPlan,
  type CropRetirementReason
} from './cropRetirementPlan';
import { useRemovalForm } from './hooks/useRemovalForm';
import SeedThinningForm from './SeedThinningForm';

import './cropRetirementDialog.css';

interface CropRetirementFormProps {
  readonly plan: CropRetirementPlan;
  readonly onConfirm: (removal: ConfirmedCropRemoval) => void;
  readonly onCancel: () => void;
}

export interface CropRetirementDialogProps {
  readonly isOpen: boolean;
  readonly plan: CropRemovalPlan;
  readonly onConfirm: (removal: ConfirmedCropRemoval) => void;
  readonly onCancel: () => void;
}

const FINAL_STATUS_REASONS = [
  CROP_END_REASONS.harvested,
  CROP_END_REASONS.dead
] as const;

function reasonOptions(
  canThin: boolean
): readonly RadioOption<CropRetirementReason>[] {
  const finalStatuses = FINAL_STATUS_REASONS.map((value) => ({
    value,
    label: tValue('bed.placement.growthStatusValues', value)
  }));
  if (!canThin) return finalStatuses;
  return [
    ...finalStatuses,
    {
      value: CROP_END_REASONS.thinned,
      label: t('bed.layout.retire_reason_thinned')
    }
  ];
}

function retirementTitle(plan: CropRetirementPlan): string {
  const [first] = plan.toRemove;
  return plan.toRemove.length === 1
    ? t('bed.layout.retire_title', { name: first.commonName })
    : t('bed.layout.retire_title_many', { count: plan.toRemove.length });
}

function ExcludedNote({
  count,
  oneKey,
  manyKey
}: {
  readonly count: number;
  readonly oneKey: I18nKey;
  readonly manyKey: I18nKey;
}): JSX.Element | null {
  if (count === 0) return null;
  return (
    <p className="crop-retirement-dialog__excluded">
      {count === 1 ? t(oneKey) : t(manyKey, { count })}
    </p>
  );
}

function CropRetirementForm({
  plan,
  onConfirm,
  onCancel
}: CropRetirementFormProps): JSX.Element {
  const { reasonField, dayField, confirm } = useRemovalForm({
    limits: plan,
    proposedReason: plan.proposedReason,
    onConfirm
  });

  return (
    <ConfirmModal
      isOpen
      variant="warning"
      title={retirementTitle(plan)}
      warningText={t('bed.layout.retire_warning')}
      describedByWarning
      confirmText={t('bed.layout.retire_confirm')}
      cancelText={t('bed.layout.retire_cancel')}
      onConfirm={confirm}
      onCancel={onCancel}
    >
      <div className="crop-retirement-dialog__form">
        <ExcludedNote
          count={plan.unsaved.length}
          oneKey="bed.layout.retire_unsaved_excluded_one"
          manyKey="bed.layout.retire_unsaved_excluded"
        />
        <ExcludedNote
          count={plan.futureEntry.length}
          oneKey="bed.layout.retire_future_excluded_one"
          manyKey="bed.layout.retire_future_excluded"
        />
        <RadioField
          label={t('bed.layout.retire_reason_legend')}
          options={reasonOptions(plan.canThin)}
          direction="column"
          {...reasonField}
        />
        <CropEndDayField
          label={t('bed.layout.retire_end_day_label')}
          {...dayField}
        />
      </div>
    </ConfirmModal>
  );
}

export default function CropRetirementDialog({
  isOpen,
  plan,
  onConfirm,
  onCancel
}: CropRetirementDialogProps): JSX.Element | null {
  if (!isOpen) return null;
  if (plan.kind === CROP_REMOVAL_PLANS.thinning) {
    return (
      <SeedThinningForm plan={plan} onConfirm={onConfirm} onCancel={onCancel} />
    );
  }
  return (
    <CropRetirementForm plan={plan} onConfirm={onConfirm} onCancel={onCancel} />
  );
}
