import { useEffect, useRef, type JSX, type ReactNode } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/touchPlan';
import Button from '../../../../shared/components/Button/Button';
import { useLockedControl } from '../../../../shared/hooks/useLockedControl';

import './touchPlan.css';

export interface TouchPlacingBarProps {
  readonly title: string;
  readonly details: string;
  readonly hasPlaced: boolean;
  readonly onFinish: () => void;
  readonly children?: ReactNode;
}

export default function TouchPlacingBar({
  title,
  details,
  hasPlaced,
  onFinish,
  children
}: TouchPlacingBarProps): JSX.Element {
  const exitRef = useRef<HTMLButtonElement>(null);
  const exit = useLockedControl({ onClick: onFinish });

  useEffect(() => exitRef.current?.focus(), []);

  return (
    <section
      className="touch-plan-placing"
      aria-label={t('touchPlan.placing.label')}
    >
      <p className="touch-plan-placing__text" aria-live="polite">
        <strong>{title}</strong>
        <span className="touch-plan-placing__names">{details}</span>
      </p>
      <Button {...exit} ref={exitRef} variant="secondary" size="sm">
        {hasPlaced
          ? t('touchPlan.placing.done')
          : t('touchPlan.placing.cancel')}
      </Button>
      {children}
    </section>
  );
}
