import { useRef, useState, type RefObject } from 'react';

import { t } from '../../../../i18n/core/t';
import type { ConfirmedCropRemoval } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { EndDayControl } from '../CropEndDayField';
import {
  validateCropRetirement,
  type CropRetirementErrors,
  type ConfirmedRemovalReason,
  type EndDayLimits
} from '../cropRetirementPlan';

interface UseRemovalFormParams<R extends ConfirmedRemovalReason> {
  readonly limits: EndDayLimits;
  readonly proposedReason: R | null;
  readonly onConfirm: (removal: ConfirmedCropRemoval) => void;
}

interface ReasonControl<R extends ConfirmedRemovalReason> {
  readonly value: R | null;
  readonly error: string | undefined;
  readonly ref: RefObject<HTMLInputElement | null>;
  readonly onChange: (reason: R) => void;
}

export interface RemovalForm<R extends ConfirmedRemovalReason> {
  readonly reasonField: ReasonControl<R>;
  readonly dayField: EndDayControl;
  readonly confirm: () => void;
}

export function useRemovalForm<R extends ConfirmedRemovalReason>({
  limits,
  proposedReason,
  onConfirm
}: UseRemovalFormParams<R>): RemovalForm<R> {
  const [reason, setReason] = useState(proposedReason);
  const [endedAt, setEndedAt] = useState(limits.maxEndDay);
  const [errors, setErrors] = useState<CropRetirementErrors>({});
  const reasonRef = useRef<HTMLInputElement>(null);
  const dayRef = useRef<HTMLInputElement>(null);

  const confirm = () => {
    const result = validateCropRetirement({ reason, endedAt }, limits);
    if (result.ok) {
      onConfirm(result.retirement);
      return;
    }
    setErrors(result.errors);
    (result.errors.reason ? reasonRef : dayRef).current?.focus();
  };

  return {
    reasonField: {
      value: reason,
      error: errors.reason && t('bed.layout.retire_reason_required'),
      ref: reasonRef,
      onChange: (next) => {
        setReason(next);
        setErrors(({ endedAt: dayError }) => ({ endedAt: dayError }));
      }
    },
    dayField: {
      value: endedAt,
      limits,
      hasError: errors.endedAt !== undefined,
      inputRef: dayRef,
      onChange: (next) => {
        setEndedAt(next);
        setErrors(({ reason: reasonError }) => ({ reason: reasonError }));
      }
    },
    confirm
  };
}
