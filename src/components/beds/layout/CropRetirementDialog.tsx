import { useId, useRef, useState, type JSX, type RefObject } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { tValue } from '../../../i18n/core/tValue';
import { ConfirmModal } from '../../../shared/components/Modal/ConfirmModal';
import { formatCivilDate } from '../../../shared/utils/formatCivilDate';
import type { CropRetirement } from '../../../types/PlantInstance/plantPlacementTypes';
import {
  validateCropRetirement,
  type CropRetirementErrors,
  type CropRetirementKind,
  type CropRetirementPlan,
  type CropRetirementReason
} from './cropRetirementPlan';

import './cropRetirementDialog.css';

interface CropRetirementFormProps {
  readonly plan: CropRetirementPlan;
  readonly onConfirm: (retirement: CropRetirement) => void;
  readonly onCancel: () => void;
}

export interface CropRetirementDialogProps extends CropRetirementFormProps {
  readonly isOpen: boolean;
}

const REASONS: readonly CropRetirementReason[] = ['harvested', 'dead'];

interface RetirementCopy {
  readonly dayLabel: I18nKey;
  readonly warning: I18nKey;
  readonly confirm: I18nKey;
}

const COPY_BY_KIND: Record<CropRetirementKind, RetirementCopy> = {
  endOfCycle: {
    dayLabel: 'bed.layout.retire_end_day_label',
    warning: 'bed.layout.retire_warning',
    confirm: 'bed.layout.retire_confirm'
  },
  thinning: {
    dayLabel: 'bed.layout.thin_day_label',
    warning: 'bed.layout.thin_warning',
    confirm: 'bed.layout.thin_confirm'
  }
};

function retirementTitle(plan: CropRetirementPlan): string {
  const [first] = plan.toRemove;
  if (plan.kind === 'thinning') {
    return t('bed.layout.thin_title', { name: first.commonName });
  }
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

interface ReasonFieldProps {
  readonly reason: CropRetirementReason | null;
  readonly hasError: boolean;
  readonly firstRadioRef: RefObject<HTMLInputElement | null>;
  readonly onChange: (reason: CropRetirementReason) => void;
}

function ReasonField({
  reason,
  hasError,
  firstRadioRef,
  onChange
}: ReasonFieldProps): JSX.Element {
  const name = useId();
  const errorId = useId();
  return (
    <fieldset
      className="crop-retirement-dialog__reasons"
      role="radiogroup"
      aria-invalid={hasError || undefined}
      aria-describedby={hasError ? errorId : undefined}
    >
      <legend className="crop-retirement-dialog__legend">
        {t('bed.layout.retire_reason_legend')}
      </legend>
      {REASONS.map((value, index) => (
        <label key={value} className="crop-retirement-dialog__option">
          <input
            ref={index === 0 ? firstRadioRef : undefined}
            className="crop-retirement-dialog__radio"
            type="radio"
            name={name}
            value={value}
            checked={reason === value}
            onChange={() => onChange(value)}
          />
          <span>{tValue('bed.placement.growthStatusValues', value)}</span>
        </label>
      ))}
      {hasError && (
        <p id={errorId} role="alert" className="crop-retirement-dialog__error">
          {t('bed.layout.retire_reason_required')}
        </p>
      )}
    </fieldset>
  );
}

interface EndDayFieldProps {
  readonly plan: CropRetirementPlan;
  readonly endedAt: string;
  readonly hasError: boolean;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly onChange: (endedAt: string) => void;
}

function EndDayField({
  plan,
  endedAt,
  hasError,
  inputRef,
  onChange
}: EndDayFieldProps): JSX.Element {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const min = plan.minEndDay ? formatCivilDate(plan.minEndDay) : '';
  return (
    <div className="crop-retirement-dialog__field">
      <label htmlFor={inputId} className="crop-retirement-dialog__label">
        {t(COPY_BY_KIND[plan.kind].dayLabel)}
      </label>
      <input
        ref={inputRef}
        id={inputId}
        className="crop-retirement-dialog__date"
        type="date"
        min={plan.minEndDay ?? undefined}
        max={plan.maxEndDay}
        value={endedAt}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? `${hintId} ${errorId}` : hintId}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={hintId} className="crop-retirement-dialog__hint">
        {t('bed.layout.retire_end_day_hint', { min })}
      </p>
      {hasError && (
        <p id={errorId} role="alert" className="crop-retirement-dialog__error">
          {t('bed.layout.retire_end_day_out_of_range', { min })}
        </p>
      )}
    </div>
  );
}

function CropRetirementForm({
  plan,
  onConfirm,
  onCancel
}: CropRetirementFormProps): JSX.Element {
  const [reason, setReason] = useState(plan.proposedReason);
  const [endedAt, setEndedAt] = useState(plan.maxEndDay);
  const [errors, setErrors] = useState<CropRetirementErrors>({});
  const firstRadioRef = useRef<HTMLInputElement>(null);
  const dayRef = useRef<HTMLInputElement>(null);
  const copy = COPY_BY_KIND[plan.kind];

  const confirm = () => {
    const result = validateCropRetirement({ reason, endedAt }, plan);
    if (result.ok) {
      onConfirm(result.retirement);
      return;
    }
    setErrors(result.errors);
    (result.errors.reason ? firstRadioRef : dayRef).current?.focus();
  };

  return (
    <ConfirmModal
      isOpen
      variant="warning"
      title={retirementTitle(plan)}
      warningText={t(copy.warning)}
      describedByWarning
      confirmText={t(copy.confirm)}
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
        {plan.kind === 'thinning' ? (
          <p className="crop-retirement-dialog__note">
            {t('bed.layout.thin_note')}
          </p>
        ) : (
          <ReasonField
            reason={reason}
            hasError={errors.reason !== undefined}
            firstRadioRef={firstRadioRef}
            onChange={(next) => {
              setReason(next);
              setErrors(({ endedAt: dayError }) => ({ endedAt: dayError }));
            }}
          />
        )}
        <EndDayField
          plan={plan}
          endedAt={endedAt}
          hasError={errors.endedAt !== undefined}
          inputRef={dayRef}
          onChange={(next) => {
            setEndedAt(next);
            setErrors(({ reason: reasonError }) => ({ reason: reasonError }));
          }}
        />
      </div>
    </ConfirmModal>
  );
}

export default function CropRetirementDialog({
  isOpen,
  ...formProps
}: CropRetirementDialogProps): JSX.Element | null {
  if (!isOpen) return null;
  return <CropRetirementForm {...formProps} />;
}
