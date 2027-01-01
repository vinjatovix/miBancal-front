import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import TextField from '../../../../shared/components/TextField/TextField';
import CropErasableField from '../CropDetailsCard/CropErasableField';
import type {
  CropTextControl,
  UndoFor
} from '../CropDetailsCard/cropDetailsTypes';
import {
  controlLockOf,
  type CropFieldLock
} from '../CropDetailsCard/cropFieldLock';
import { cropValueHint } from '../CropDetailsCard/cropValueHint';
import { useErrorFocus } from '../CropDetailsCard/useErrorFocus';

interface CropNurseryFieldProps {
  readonly nursery: CropTextControl;
  readonly lock: CropFieldLock | undefined;
  readonly undoFor?: UndoFor;
}

export default function CropNurseryField({
  nursery,
  lock,
  undoFor
}: CropNurseryFieldProps): JSX.Element {
  const inputRef = useErrorFocus<HTMLInputElement>(nursery.error);
  const label = t('cropDetails.nursery.label');

  return (
    <CropErasableField
      label={label}
      control={nursery}
      lock={lock}
      fieldRef={inputRef}
    >
      <TextField
        ref={inputRef}
        label={label}
        type="text"
        value={nursery.value}
        hint={lock?.reason ?? cropValueHint(nursery)}
        error={nursery.error?.message}
        footer={undoFor?.(nursery)}
        {...controlLockOf(lock)}
        onChange={nursery.onChange}
      />
    </CropErasableField>
  );
}
