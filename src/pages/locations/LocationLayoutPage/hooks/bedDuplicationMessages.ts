import { t } from '../../../../i18n/core/t';
import type { DuplicationResult } from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';
import { summarizeDuplication } from '../../../../shared/utils/bedDuplication/duplicationSummary';

function outsideNotice(count: number): string {
  if (count === 0) return '';
  return count === 1
    ? t('bed.duplicate.outside_one')
    : t('bed.duplicate.outside_many', { count });
}

function successSentence(
  result: DuplicationResult,
  bedName: string,
  withCrops: boolean
): string {
  const count = result.created.length;
  const one = count === 1;
  if (withCrops) {
    return one
      ? t('bed.duplicate.success_crops_one', { name: bedName })
      : t('bed.duplicate.success_crops_many', { count, name: bedName });
  }
  return one
    ? t('bed.duplicate.success_one', { name: bedName })
    : t('bed.duplicate.success_many', { count, name: bedName });
}

export function duplicationSuccessMessage(
  result: DuplicationResult,
  bedName: string
): string {
  const figures = summarizeDuplication(result);
  return [
    successSentence(result, bedName, result.cropsRequested),
    outsideNotice(figures.outsideFrameCount)
  ]
    .filter(Boolean)
    .join(' ');
}
