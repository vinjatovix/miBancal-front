import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import {
  SELECTION_REMINDER_BLOCKS,
  type SelectionReminderBlock,
  type SelectionReminderPlan
} from './selectionReminderPlan';

const REMINDER_BLOCK_KEYS: Record<
  Exclude<SelectionReminderBlock, typeof SELECTION_REMINDER_BLOCKS.empty>,
  I18nKey
> = {
  [SELECTION_REMINDER_BLOCKS.unsaved]: 'bed.layout.reminder_blocked.unsaved',
  [SELECTION_REMINDER_BLOCKS.notLiving]: 'bed.layout.reminder_blocked.notLiving'
};

export function reminderBlockReason(
  plan: SelectionReminderPlan
): string | undefined {
  return plan.ok || plan.reason === SELECTION_REMINDER_BLOCKS.empty
    ? undefined
    : t(REMINDER_BLOCK_KEYS[plan.reason]);
}
