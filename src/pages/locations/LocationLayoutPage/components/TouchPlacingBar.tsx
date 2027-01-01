import { useEffect, useRef, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/touchPlan';
import Button from '../../../../shared/components/Button/Button';
import { useLockedControl } from '../../../../shared/hooks/useLockedControl';
import type { PlacingView } from '../hooks/touch/usePlacingBatch';

import './touchPlan.css';

export interface TouchPlacingBarProps {
  readonly view: PlacingView;
  readonly onFinish: () => void;
}

function progressText({ placed, remaining, bedName }: PlacingView): string {
  const values = { count: String(remaining), bed: bedName };
  if (placed === 0) {
    return remaining === 1
      ? t('touchPlan.placing.pending_one', values)
      : t('touchPlan.placing.pending', values);
  }
  return remaining === 1
    ? t('touchPlan.placing.missing_one', values)
    : t('touchPlan.placing.missing', values);
}

export default function TouchPlacingBar({
  view,
  onFinish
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
        <strong>{progressText(view)}</strong>
        <span className="touch-plan-placing__names">
          {view.plantNames.join(', ')}
        </span>
      </p>
      <Button {...exit} ref={exitRef} variant="secondary" size="sm">
        {view.placed === 0
          ? t('touchPlan.placing.cancel')
          : t('touchPlan.placing.done')}
      </Button>
    </section>
  );
}
