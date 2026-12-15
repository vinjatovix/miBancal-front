import { useId, type ReactNode } from 'react';

import type { AgendaGroup, AgendaItem } from '../../utils/agendaGroups';
import { agendaGroupTitle } from '../../utils/reminderTexts';

import './agendaDayGroup.css';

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
  const headingId = useId();
  return (
    <section className="agenda-day" aria-labelledby={headingId}>
      <h2
        id={headingId}
        className={`agenda-day__title agenda-day__title--${group.kind}`}
      >
        {agendaGroupTitle(group, today)}
      </h2>
      <ul className="agenda-day__list">
        {group.items.map((item) => (
          <li key={item.view.id} className="agenda-day__item">
            {renderItem(item)}
          </li>
        ))}
      </ul>
    </section>
  );
}
