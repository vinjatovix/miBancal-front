import type { ReactNode } from 'react';

import JournalDayGroup from '../../../journal/components/JournalDayGroup/JournalDayGroup';
import type { AgendaGroup, AgendaItem } from '../../utils/agendaGroups';
import { agendaGroupTitle } from '../../utils/reminderTexts';

export interface AgendaDayGroupProps {
  readonly group: AgendaGroup;
  readonly today: string;
  readonly renderItem: (item: AgendaItem) => ReactNode;
}

export default function AgendaDayGroup({
  group,
  today,
  renderItem
}: AgendaDayGroupProps) {
  return (
    <JournalDayGroup
      title={agendaGroupTitle(group, today)}
      isOverdue={group.kind === 'overdue'}
      items={group.items}
      keyOf={(item) => item.view.id}
      renderItem={renderItem}
    />
  );
}
