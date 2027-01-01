import { useState, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import { tValue } from '../../../i18n/core/tValue';
import { ConfirmModal } from '../../../shared/components/Modal/ConfirmModal';
import Select from '../../../shared/components/Select/Select';
import { useIsControlLocked } from '../../../shared/hooks/controlLock';
import {
  CROP_GROWTH_STATUSES,
  isFinalGrowthStatus,
  isKnownGrowthStatus
} from '../../../shared/utils/cropGrowthStatus';
import type { CropGrowthStatus } from '../../../types/PlantInstance/PlantInstance';
import type { CropGrowthStatusView } from '../../../types/PlantInstance/plantPlacementTypes';
import {
  resolveCropGrowthStatusSelection,
  summarizeCropGrowthStatuses,
  type SelectedCropStatus
} from './cropGrowthStatusSelection';

import './cropGrowthStatusControl.css';

export interface CropGrowthStatusControlProps {
  readonly crops: readonly SelectedCropStatus[];
  readonly onChange: (status: CropGrowthStatus) => void;
  readonly disabled?: boolean;
}

const CONSEQUENCE_KEYS = [
  'bed.layout.growth_status_confirm_not_living',
  'bed.layout.growth_status_confirm_no_associations',
  'bed.layout.growth_status_confirm_no_transplant',
  'bed.layout.growth_status_confirm_no_reminders'
] as const;

function statusLabel(status: CropGrowthStatusView): string {
  return tValue('bed.placement.growthStatusValues', status);
}

function controlLabel(crops: readonly SelectedCropStatus[]): string {
  return crops.length === 1
    ? t('bed.layout.growth_status_label', { name: crops[0].name })
    : t('bed.layout.growth_status_label_many', { count: crops.length });
}

function cropsChangingTo(
  crops: readonly SelectedCropStatus[],
  status: CropGrowthStatus
): readonly SelectedCropStatus[] {
  return crops.filter(
    (crop) => isKnownGrowthStatus(crop.status) && crop.status !== status
  );
}

function confirmTitle(
  crops: readonly SelectedCropStatus[],
  status: CropGrowthStatus
): string {
  const changing = cropsChangingTo(crops, status);
  const label = statusLabel(status);
  return changing.length === 1
    ? t('bed.layout.growth_status_confirm_title', {
        name: changing[0].name,
        status: label
      })
    : t('bed.layout.growth_status_confirm_title_many', {
        count: changing.length,
        status: label
      });
}

function UnknownGrowthStatus(): JSX.Element {
  return (
    <div className="crop-growth-status-control">
      <span className="crop-growth-status-control__value">
        {statusLabel('unknown')}
      </span>
      <span className="crop-growth-status-control__hint">
        {t('bed.layout.growth_status_unknown_hint')}
      </span>
    </div>
  );
}

function StatusHint({
  shared,
  hasUnknown
}: {
  readonly shared: CropGrowthStatus | null;
  readonly hasUnknown: boolean;
}): JSX.Element | null {
  if (hasUnknown) {
    return (
      <span className="crop-growth-status-control__hint">
        {t('bed.layout.growth_status_unknown_skipped')}
      </span>
    );
  }
  if (shared && isFinalGrowthStatus(shared)) {
    return (
      <span className="crop-growth-status-control__hint">
        {t('bed.layout.growth_status_final_hint')}
      </span>
    );
  }
  return null;
}

export default function CropGrowthStatusControl({
  crops,
  onChange,
  disabled = false
}: CropGrowthStatusControlProps): JSX.Element {
  const isLocked = useIsControlLocked();
  const [pending, setPending] = useState<CropGrowthStatus | null>(null);

  const { editable, shared, hasUnknown } = summarizeCropGrowthStatuses(
    crops.map((crop) => crop.status)
  );
  if (editable.length === 0) return <UnknownGrowthStatus />;

  const handleSelect = (value: string) => {
    if (isLocked || !isKnownGrowthStatus(value)) return;
    const selection = resolveCropGrowthStatusSelection(editable, value);
    if (selection === 'confirm') setPending(value);
    if (selection === 'apply') onChange(value);
  };

  const confirm = () => {
    if (pending) onChange(pending);
    setPending(null);
  };

  const pendingLabel = pending ? statusLabel(pending) : '';

  return (
    <div className="crop-growth-status-control">
      <Select
        selectSize="sm"
        className="crop-growth-status-control__select"
        aria-label={controlLabel(crops)}
        placeholder={shared ? undefined : t('bed.layout.growth_status_mixed')}
        options={CROP_GROWTH_STATUSES.map((option) => ({
          value: option,
          label: statusLabel(option)
        }))}
        value={pending ?? shared ?? ''}
        disabled={disabled && !isLocked}
        aria-disabled={isLocked || undefined}
        onChange={(event) => handleSelect(event.target.value)}
      />
      <StatusHint shared={shared} hasUnknown={hasUnknown} />
      <ConfirmModal
        isOpen={pending !== null}
        role="alertdialog"
        variant="warning"
        title={pending ? confirmTitle(crops, pending) : ''}
        confirmText={t('bed.layout.growth_status_confirm_action', {
          status: pendingLabel
        })}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      >
        <p>{t('bed.layout.growth_status_confirm_intro')}</p>
        <ul className="crop-growth-status-control__consequences">
          {CONSEQUENCE_KEYS.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
        <p>{t('bed.layout.growth_status_confirm_reversible')}</p>
        {pending === 'harvested' && (
          <p>{t('bed.layout.growth_status_confirm_harvest_note')}</p>
        )}
      </ConfirmModal>
    </div>
  );
}
