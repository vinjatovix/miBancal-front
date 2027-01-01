import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import { PENDING_CHOICES, type PendingChoice } from './transplantPending';

export interface TransplantSummary {
  readonly bed: string;
  readonly moved: number;
  readonly left: number;
  readonly choice: PendingChoice | null;
  readonly origin: string | null;
  readonly isUnplaced: boolean;
}

function movedMessage({ bed, moved }: TransplantSummary): string {
  return moved === 1
    ? t('transplant.toast.moved_one', { bed })
    : t('transplant.toast.moved', { count: moved, bed });
}

function stayingMessage(summary: TransplantSummary): string {
  const { left, origin } = summary;
  const params = { count: left, moved: movedMessage(summary) };
  if (origin === null) {
    return left === 1
      ? t('transplant.toast.staying_unnamed_one', params)
      : t('transplant.toast.staying_unnamed', params);
  }
  return left === 1
    ? t('transplant.toast.staying_one', { origin, ...params })
    : t('transplant.toast.staying', { origin, ...params });
}

export function transplantSuccessMessage(summary: TransplantSummary): string {
  switch (summary.choice) {
    case PENDING_CHOICES.leave:
      return stayingMessage(summary);
    case PENDING_CHOICES.bring:
      return t('transplant.toast.bringing', {
        count: summary.left,
        moved: movedMessage(summary)
      });
    case null:
      return summary.isUnplaced
        ? t('transplant.toast.unplaced', { moved: movedMessage(summary) })
        : movedMessage(summary);
  }
}
