import { useId, type ReactNode } from 'react';

import './journalDayGroup.css';

export interface JournalDayGroupProps<T> {
  readonly title: string;
  readonly isOverdue?: boolean;
  readonly items: readonly T[];
  readonly keyOf: (item: T) => string;
  readonly renderItem: (item: T) => ReactNode;
}

export default function JournalDayGroup<T>({
  title,
  isOverdue = false,
  items,
  keyOf,
  renderItem
}: JournalDayGroupProps<T>) {
  const headingId = useId();
  return (
    <section className="journal-day">
      <h3
        id={headingId}
        className={`journal-day__title ${isOverdue ? 'journal-day__title--overdue' : ''}`}
      >
        {title}
      </h3>
      <ul className="journal-day__list" aria-labelledby={headingId}>
        {items.map((item) => (
          <li key={keyOf(item)} className="journal-day__item">
            {renderItem(item)}
          </li>
        ))}
      </ul>
    </section>
  );
}
