import { useId, useState, type JSX, type ReactNode } from 'react';

import Button from '../../../../../shared/components/Button/Button';

export interface OutlookDisclosureProps {
  readonly label: string;
  readonly children: ReactNode;
}

export default function OutlookDisclosure({
  label,
  children
}: OutlookDisclosureProps): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();

  return (
    <div className="outlook-disclosure">
      <Button
        variant="neutral"
        size="sm"
        icon={expanded ? 'chevron_up' : 'chevron_down'}
        iconPosition="end"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => setExpanded((current) => !current)}
      >
        {label}
      </Button>
      <div
        id={contentId}
        className="outlook-disclosure__content"
        hidden={!expanded}
      >
        {children}
      </div>
    </div>
  );
}
