import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import '../../../../i18n/messages/transplant';
import { TRANSPLANT_BLOCKS, type TransplantBlock } from './transplantPlan';

const TRANSPLANT_BLOCK_KEYS: Record<
  Exclude<TransplantBlock, typeof TRANSPLANT_BLOCKS.empty>,
  I18nKey
> = {
  [TRANSPLANT_BLOCKS.unsaved]: 'transplant.block.unsaved',
  [TRANSPLANT_BLOCKS.noCandidates]: 'transplant.block.no_candidates'
};

export function transplantBlockReason(
  block: TransplantBlock | null | undefined
): string | undefined {
  return block && block !== TRANSPLANT_BLOCKS.empty
    ? t(TRANSPLANT_BLOCK_KEYS[block])
    : undefined;
}
