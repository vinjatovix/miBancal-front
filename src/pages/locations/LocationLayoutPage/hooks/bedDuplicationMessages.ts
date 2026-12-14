import { t } from '../../../../i18n/core/t';
import type { DuplicationOutcome } from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';
import type { BedCopyFailure } from './bedCopyFailure';

export type BedCopyReloadFailure = Exclude<BedCopyFailure, 'retryable'>;

function outsideNotice(count: number): string {
  if (count === 0) return '';
  return count === 1
    ? t('bed.duplicate.outside_one')
    : t('bed.duplicate.outside_many', { count });
}

function successSentence(outcome: DuplicationOutcome, bedName: string): string {
  const count = outcome.copyIds.length;
  const one = count === 1;
  if (outcome.withCrops) {
    return one
      ? t('bed.duplicate.success_crops_one', { name: bedName })
      : t('bed.duplicate.success_crops_many', { count, name: bedName });
  }
  return one
    ? t('bed.duplicate.success_one', { name: bedName })
    : t('bed.duplicate.success_many', { count, name: bedName });
}

export function duplicationSuccessMessage(
  outcome: DuplicationOutcome,
  bedName: string
): string {
  return [
    successSentence(outcome, bedName),
    outsideNotice(outcome.outsideFrameCount)
  ]
    .filter(Boolean)
    .join(' ');
}

export function duplicationFailureMessage(
  failure: BedCopyReloadFailure
): string {
  switch (failure) {
    case 'layoutChanged':
      return t('bed.duplicate.layout_changed');
    case 'sourceMissing':
      return t('bed.duplicate.source_missing');
    case 'unconfirmed':
      return t('bed.duplicate.unconfirmed');
  }
}
