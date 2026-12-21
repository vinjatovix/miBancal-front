import { useId, type ReactNode } from 'react';

import { logDayTitle } from '../../utils/cultivationLogTexts';
import type { LogDayGroup as LogDayGroupData } from '../../utils/logDayGroups';
import type { LogEntryView } from '../../utils/logEntryView';

import './logDayGroup.css';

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
  const headingId = useId();
  return (
    <section className="log-day" aria-labelledby={headingId}>
      <h2 id={headingId} className="log-day__title">
        {logDayTitle(group.date, today)}
      </h2>
      <ul className="log-day__list" aria-labelledby={headingId}>
        {group.entries.map((view) => (
          <li key={view.id} className="log-day__item">
            {renderEntry(view)}
          </li>
        ))}
      </ul>
    </section>
  );
}
