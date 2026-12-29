import type { ReactNode } from 'react';

import './journalEmptyState.css';

export interface JournalEmptyStateProps {
  readonly title: string;
  readonly text?: string;
  readonly children?: ReactNode;
}

export default function JournalEmptyState({
  title,
  text,
  children
}: JournalEmptyStateProps) {
  return (
    <div className="journal-empty">
      <p className="journal-empty__title">{title}</p>
      {text && <p className="journal-empty__text">{text}</p>}
      {children}
    </div>
  );
}
