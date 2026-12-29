import type { JSX, ReactNode } from 'react';

import './notice.css';

export interface NoticeProps {
  readonly text: string;
  readonly tone?: 'neutral' | 'warning';
  readonly density?: 'default' | 'compact';
  readonly isAlert?: boolean;
  readonly children?: ReactNode;
}

export default function Notice({
  text,
  tone = 'neutral',
  density = 'default',
  isAlert = false,
  children
}: NoticeProps): JSX.Element {
  return (
    <div className={`app-notice app-notice--${tone} app-notice--${density}`}>
      <p role={isAlert ? 'alert' : undefined} className="app-notice__text">
        {text}
      </p>
      {children}
    </div>
  );
}
