import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import '../../../../i18n/messages/transplant';
import {
  TOAST_VARIANTS,
  type ToastVariant
} from '../../../../shared/toast/toastStore';
import {
  TRANSPLANT_FAILURES,
  type TransplantFailure,
  type TransplantFailureKind
} from './transplantFailure';

export interface TransplantFailureFeedback {
  readonly message: string;
  readonly variant: Extract<
    ToastVariant,
    typeof TOAST_VARIANTS.error | typeof TOAST_VARIANTS.warning
  >;
}

const MESSAGE_KEYS: Readonly<Record<TransplantFailureKind, I18nKey>> = {
  outOfBounds: 'transplant.failure.out_of_bounds',
  collidesWithExisting: 'transplant.failure.collides_existing',
  collidesInternally: 'transplant.failure.collides_internal',
  bedChanged: 'transplant.toast.bed_changed',
  differentOwner: 'transplant.failure.different_owner',
  notLiving: 'transplant.failure.not_living',
  cropChanged: 'transplant.toast.crop_changed',
  invalidDay: 'transplant.day.error_server',
  destinationGone: 'transplant.failure.destination_gone',
  validation: 'transplant.failure.validation',
  tooMany: 'transplant.failure.too_many',
  error: 'transplant.failure.error'
};

const WARNING_KINDS: ReadonlySet<TransplantFailureKind> = new Set([
  TRANSPLANT_FAILURES.bedChanged,
  TRANSPLANT_FAILURES.cropChanged
]);

export function transplantFailureFeedback(
  failure: TransplantFailure
): TransplantFailureFeedback {
  return {
    message: t(MESSAGE_KEYS[failure.kind], {
      fields: (failure.fields ?? []).join(', ')
    }),
    variant: WARNING_KINDS.has(failure.kind)
      ? TOAST_VARIANTS.warning
      : TOAST_VARIANTS.error
  };
}

export function transplantFailureMessage(
  failure: TransplantFailure | null
): string | null {
  if (!failure || failure.kind === TRANSPLANT_FAILURES.invalidDay) return null;
  return transplantFailureFeedback(failure).message;
}
