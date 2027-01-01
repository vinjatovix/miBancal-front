import '../../../i18n/messages/journal';
import type { I18nKey } from '../../../i18n/core/types';
import { LOG_TYPES } from '../../../types/CultivationLog/cultivationLogValues';
import { REMINDER_TYPES } from '../../../types/Reminder/Reminder';
import type { TaskType } from './taskTypes';

export interface TaskTypeGroup<T extends TaskType = TaskType> {
  readonly titleKey: I18nKey;
  readonly types: readonly T[];
}

const TASK_TYPE_GROUPS: readonly TaskTypeGroup[] = [
  {
    titleKey: 'journal.typeGroups.daily',
    types: [
      LOG_TYPES.watering,
      LOG_TYPES.fertilization,
      LOG_TYPES.weeding,
      LOG_TYPES.harvest
    ]
  },
  {
    titleKey: 'journal.typeGroups.soil',
    types: [LOG_TYPES.soilPreparation, LOG_TYPES.mulching]
  },
  {
    titleKey: 'journal.typeGroups.plants',
    types: [
      LOG_TYPES.sowing,
      LOG_TYPES.thinning,
      LOG_TYPES.prickingOut,
      LOG_TYPES.transplant,
      LOG_TYPES.seedlingPlanting,
      LOG_TYPES.staking,
      LOG_TYPES.pruning
    ]
  },
  {
    titleKey: 'journal.typeGroups.health',
    types: [LOG_TYPES.treatment, LOG_TYPES.recovery]
  },
  {
    titleKey: 'journal.typeGroups.other',
    types: [REMINDER_TYPES.rotation, LOG_TYPES.handover]
  }
];

export function groupTaskTypes<T extends TaskType>(
  types: readonly T[]
): readonly TaskTypeGroup<T>[] {
  return TASK_TYPE_GROUPS.map((group) => ({
    titleKey: group.titleKey,
    types: group.types.flatMap((type) =>
      types.filter((offered) => offered === type)
    )
  })).filter((group) => group.types.length > 0);
}
