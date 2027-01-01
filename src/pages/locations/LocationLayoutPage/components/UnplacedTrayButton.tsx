import { useEffect, useRef, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/beds';
import Button from '../../../../shared/components/Button/Button';
import { useLockedControl } from '../../../../shared/hooks/useLockedControl';

export interface UnplacedTrayButtonProps {
  readonly count: number;
  readonly takesFocus: boolean;
  readonly onOpen: () => void;
}

export default function UnplacedTrayButton({
  count,
  takesFocus,
  onOpen
}: UnplacedTrayButtonProps): JSX.Element {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const control = useLockedControl({ onClick: onOpen });

  useEffect(() => {
    if (takesFocus) buttonRef.current?.focus();
  }, [takesFocus]);

  return (
    <div className="layout-catalog-reopen layout-catalog-reopen--tray">
      <Button
        {...control}
        ref={buttonRef}
        variant="primary"
        size="sm"
        aria-haspopup="dialog"
      >
        {t('bed.layout.tray_open', { count: String(count) })}
      </Button>
    </div>
  );
}
