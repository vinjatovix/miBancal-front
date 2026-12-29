import type { ReactNode } from 'react';

import type { JournalRegionProps } from '../../utils/journalRegion';

import './journalPanel.css';

export interface JournalPanelProps {
  readonly region: JournalRegionProps;
  readonly titleId: string;
  readonly title: string;
  readonly intro: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}

export default function JournalPanel({
  region,
  titleId,
  title,
  intro,
  action,
  children
}: JournalPanelProps) {
  return (
    <section className="journal-panel" {...region}>
      <div className="journal-panel__container">
        <div className="journal-panel__header">
          <div className="journal-panel__heading">
            <h2 id={titleId} tabIndex={-1} className="journal-panel__title">
              {title}
            </h2>
            <p className="journal-panel__intro">{intro}</p>
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}
