import { useState, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import Button from '../../../../shared/components/Button/Button';
import type { CropEraseAllControl } from './cropDetailsTypes';

interface CropEraseAllButtonProps extends CropEraseAllControl {
  readonly field: string;
  readonly isMixed: boolean;
  readonly disabled: boolean;
}

export default function CropEraseAllButton({
  field,
  isMixed,
  isPending,
  disabled,
  onToggle
}: CropEraseAllButtonProps): JSX.Element {
  const [wasUsed, setWasUsed] = useState(false);
  const isCancelled = wasUsed && isMixed;

  const toggle = () => {
    setWasUsed(true);
    onToggle();
  };

  return (
    <>
      <Button
        size="sm"
        aria-label={
          isPending
            ? t('cropDetails.eraseAll.cancel_label', { field })
            : t('cropDetails.eraseAll.label', { field })
        }
        disabled={disabled}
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
