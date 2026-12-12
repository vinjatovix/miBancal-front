import { useId, useState, type JSX, type ReactNode } from 'react';

import Button from '../../../../../shared/components/Button/Button';

export interface OutlookDisclosureProps {
  readonly label: string;
  readonly children: ReactNode;
  readonly defaultExpanded?: boolean;
  readonly headingLevel?: 4;
}

export default function OutlookDisclosure({
  label,
  children,
  defaultExpanded = false,
  headingLevel
}: OutlookDisclosureProps): JSX.Element {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const contentId = useId();
  const toggle = (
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
  );

  return (
    <div className="outlook-disclosure">
      {headingLevel === 4 ? (
        <h4 className="outlook-disclosure__heading">{toggle}</h4>
      ) : (
        toggle
      )}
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
