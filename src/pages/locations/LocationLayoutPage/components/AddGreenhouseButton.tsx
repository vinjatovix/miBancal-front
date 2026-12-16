import { useId, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { useToastActions } from '../../../../shared/toast/useToast';

export interface AddGreenhouseButtonProps {
  readonly hasPositionChanges: boolean;
  readonly isSavingPosition: boolean;
  readonly onAddGreenhouse: () => void;
  readonly size?: 'sm' | 'md';
  readonly className?: string;
}

function blockedReason(
  hasPositionChanges: boolean,
  isSavingPosition: boolean
): string | undefined {
  if (isSavingPosition) return t('bed.layout.greenhouse.disabled_saving');
  return hasPositionChanges
    ? t('bed.layout.greenhouse.disabled_dirty')
    : undefined;
}

export default function AddGreenhouseButton({
  hasPositionChanges,
  isSavingPosition,
  onAddGreenhouse,
  size = 'md',
  className
}: AddGreenhouseButtonProps): JSX.Element {
  const toast = useToastActions();
  const reasonId = useId();
  const reason = blockedReason(hasPositionChanges, isSavingPosition);

  return (
    <>
      <Button
        variant="secondary"
        size={size}
        className={className}
        aria-disabled={reason ? true : undefined}
        aria-describedby={reason ? reasonId : undefined}
        onClick={() => {
          if (reason) {
            toast.showToast({ message: reason, variant: 'info' });
            return;
          }
          onAddGreenhouse();
        }}
      >
        {t('bed.layout.greenhouse.add')}
      </Button>
      {reason && (
        <span id={reasonId} className="sr-only">
          {reason}
        </span>
      )}
    </>
  );
}
