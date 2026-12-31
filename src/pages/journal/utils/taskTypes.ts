import '../../../i18n/messages/journal';
import type { I18nKey } from '../../../i18n/core/types';
import type { LogType } from '../../../types/CultivationLog/cultivationLogValues';
import type { ReminderType } from '../../../types/Reminder/Reminder';

export type TaskType = LogType | ReminderType;

export function taskTypeKey(type: TaskType): I18nKey {
  return `journal.taskTypes.${type}`;
}
