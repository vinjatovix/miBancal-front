import type { ReactNode } from 'react';

import JournalDayGroup from '../../../journal/components/JournalDayGroup/JournalDayGroup';
import { logDayTitle } from '../../utils/cultivationLogTexts';
import type { LogDayGroup as LogDayGroupData } from '../../utils/logDayGroups';
import type { LogEntryView } from '../../utils/logEntryView';

export interface LogDayGroupProps {
  readonly group: LogDayGroupData<LogEntryView>;
  readonly today: string;
  readonly renderEntry: (view: LogEntryView) => ReactNode;
}

export default function LogDayGroup({
  group,
  today,
  renderEntry
}: LogDayGroupProps) {
  return (
    <JournalDayGroup
      title={logDayTitle(group.date, today)}
      items={group.entries}
      keyOf={(view) => view.id}
      renderItem={renderEntry}
    />
  );
}
