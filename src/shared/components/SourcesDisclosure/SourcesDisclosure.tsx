import type { ReactNode } from 'react';

import './sourcesDisclosure.css';

interface SourcesDisclosureProps {
  readonly summary: string;
  readonly children: ReactNode;
}

export function SourcesDisclosure({
  summary,
  children
}: SourcesDisclosureProps) {
  return (
    <details className="sources-disclosure">
      <summary className="sources-disclosure__summary">{summary}</summary>
      <ul className="sources-disclosure__list">{children}</ul>
    </details>
  );
}
