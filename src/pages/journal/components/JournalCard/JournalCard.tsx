import { useId, type ReactNode } from 'react';

import Icon from '../../../../shared/components/Icon/Icon';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';

import './journalCard.css';

export interface JournalCardProps {
  readonly id: string;
  readonly label?: string;
  readonly icon: IconName;
  readonly title: string;
  readonly subject?: string;
  readonly aside?: ReactNode;
  readonly place?: ReactNode;
  readonly children?: ReactNode;
  readonly meta?: ReactNode;
  readonly actions?: ReactNode;
}

export default function JournalCard({
  id,
  label,
  icon,
  title,
  subject,
  aside,
  place,
  children,
  meta,
  actions
}: JournalCardProps) {
  const titleId = useId();
  return (
    <article
      id={id}
      className="journal-card"
      aria-label={label}
      aria-labelledby={label ? undefined : titleId}
      tabIndex={-1}
    >
      <span className="journal-card__icon">
        <Icon name={icon} decorative />
      </span>
      <header className="journal-card__header">
        <div className="journal-card__heading">
          <h4 id={titleId} className="journal-card__title">
            {title}
          </h4>
          {subject && <p className="journal-card__subject">{subject}</p>}
          {place && <div className="journal-card__place">{place}</div>}
        </div>
        <div className="journal-card__aside">{aside}</div>
      </header>
      {children}
      {(meta || actions) && (
        <div className="journal-card__footer">
          <div className="journal-card__meta">{meta}</div>
          {actions}
        </div>
      )}
    </article>
  );
}
