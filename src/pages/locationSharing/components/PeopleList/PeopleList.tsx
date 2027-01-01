import type { JSX, ReactNode } from 'react';

import './peopleList.css';

export interface PeopleListItem {
  readonly id: string;
  readonly name: string;
  readonly detail: string;
  readonly action: ReactNode;
}

interface PeopleListProps {
  readonly labelledBy: string;
  readonly items: readonly PeopleListItem[];
}

export default function PeopleList({
  labelledBy,
  items
}: PeopleListProps): JSX.Element {
  return (
    <ul className="people-list" aria-labelledby={labelledBy}>
      {items.map(({ id, name, detail, action }) => (
        <li key={id} className="people-list__item">
          <div className="people-list__person">
            <span className="people-list__name">{name}</span>
            <span className="people-list__detail">{detail}</span>
          </div>
          {action}
        </li>
      ))}
    </ul>
  );
}
