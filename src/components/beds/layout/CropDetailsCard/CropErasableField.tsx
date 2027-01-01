import type { JSX, ReactNode, RefObject } from 'react';

import CropEraseAllButton from './CropEraseAllButton';
import type { CropTextControl } from './cropDetailsTypes';
import type { CropFieldLock } from './cropFieldLock';

interface CropErasableFieldProps {
  readonly label: string;
  readonly control: CropTextControl;
  readonly lock: CropFieldLock | undefined;
  readonly fieldRef: RefObject<HTMLElement | null>;
  readonly children: ReactNode;
}

export default function CropErasableField({
  label,
  control: { isMixed, eraseAll },
  lock,
  fieldRef,
  children
}: CropErasableFieldProps): JSX.Element {
  return (
    <div className="crop-details-card__field">
      {children}
      {eraseAll && (
        <CropEraseAllButton
          {...eraseAll}
          field={label}
          isMixed={isMixed}
          lock={lock}
          fieldRef={fieldRef}
        />
      )}
    </div>
  );
}
