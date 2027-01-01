import {
  useLayoutEffect,
  useRef,
  useState,
  type JSX,
  type RefObject
} from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import Button from '../../../../shared/components/Button/Button';
import type { CropEraseAllControl } from './cropDetailsTypes';
import { controlLockOf, type CropFieldLock } from './cropFieldLock';

interface CropEraseAllButtonProps extends CropEraseAllControl {
  readonly field: string;
  readonly isMixed: boolean;
  readonly lock: CropFieldLock | undefined;
  readonly fieldRef: RefObject<HTMLElement | null>;
}

export default function CropEraseAllButton({
  field,
  isMixed,
  isPending,
  lock,
  fieldRef,
  onToggle
}: CropEraseAllButtonProps): JSX.Element {
  const [wasUsed, setWasUsed] = useState(false);
  const isCancelled = wasUsed && isMixed;
  const { disabled, readOnly } = controlLockOf(lock);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const button = buttonRef.current;
    const field = fieldRef.current;
    return () => {
      if (button === document.activeElement) field?.focus();
    };
  }, [fieldRef]);

  const toggle = () => {
    if (readOnly) return;
    setWasUsed(true);
    onToggle();
  };

  return (
    <>
      <Button
        ref={buttonRef}
        size="sm"
        aria-label={
          isPending
            ? t('cropDetails.eraseAll.cancel_label', { field })
            : t('cropDetails.eraseAll.label', { field })
        }
        disabled={disabled}
        aria-disabled={readOnly || undefined}
        onClick={toggle}
      >
        {isPending
          ? t('cropDetails.eraseAll.cancel')
          : t('cropDetails.eraseAll.action')}
      </Button>
      <output className="sr-only">
        {isPending && t('cropDetails.eraseAll.announced', { field })}
        {isCancelled && t('cropDetails.eraseAll.cancelled', { field })}
      </output>
    </>
  );
}
