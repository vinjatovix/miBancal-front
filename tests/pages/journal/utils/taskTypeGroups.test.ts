import { describe, expect, it } from 'vitest';

import { t } from '../../../../src/i18n/core/t';
import { groupTaskTypes } from '../../../../src/pages/journal/utils/taskTypeGroups';
import { LOG_TYPES } from '../../../../src/types/CultivationLog/cultivationLogValues';
import { REMINDER_TYPES } from '../../../../src/types/Reminder/Reminder';

const ALL_TYPES = [
  ...new Set([...Object.values(LOG_TYPES), ...Object.values(REMINDER_TYPES)])
];

function titledGroups(types: Parameters<typeof groupTaskTypes>[0]) {
  return groupTaskTypes(types).map((group) => [t(group.titleKey), group.types]);
}

describe('groupTaskTypes', () => {
  it('orders every type inside the five titled groups', () => {
    expect(titledGroups(ALL_TYPES)).toEqual([
      ['Día a día', ['watering', 'fertilization', 'weeding', 'harvest']],
      ['Tierra', ['soilPreparation', 'mulching']],
      [
        'Plantas',
        [
          'sowing',
          'thinning',
          'prickingOut',
          'transplant',
          'seedlingPlanting',
          'staking',
          'pruning'
        ]
      ],
      ['Salud', ['treatment', 'recovery']],
      ['Otros', ['rotation', 'handover']]
    ]);
  });

  it('leaves out the groups without types', () => {
    expect(titledGroups([REMINDER_TYPES.rotation])).toEqual([
      ['Otros', ['rotation']]
    ]);
  });

  it.each(ALL_TYPES)('places %s in a single group', (type) => {
    const holders = groupTaskTypes(ALL_TYPES).filter((group) =>
      group.types.includes(type)
    );

    expect(holders).toHaveLength(1);
  });
});
