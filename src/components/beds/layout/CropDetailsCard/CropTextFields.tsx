import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import TextArea from '../../../../shared/components/TextArea/TextArea';
import TextField from '../../../../shared/components/TextField/TextField';
import CropErasableField from './CropErasableField';
import type { CropTextControl, UndoFor } from './cropDetailsTypes';
import { controlLockOf, type CropFieldLock } from './cropFieldLock';
import { cropValueHint } from './cropValueHint';
import { useErrorFocus } from './useErrorFocus';

interface CropTextFieldsProps {
  readonly variety: CropTextControl;
  readonly notes: CropTextControl;
  readonly lock: CropFieldLock | undefined;
  readonly undoFor?: UndoFor;
}

export default function CropTextFields({
  variety,
  notes,
  lock,
  undoFor
}: CropTextFieldsProps): JSX.Element {
  const varietyRef = useErrorFocus<HTMLInputElement>(variety.error);
  const notesRef = useErrorFocus<HTMLTextAreaElement>(notes.error);
  const varietyLabel = t('cropDetails.variety.label');
  const notesLabel = t('cropDetails.notes.label');

  return (
    <>
      <CropErasableField
        label={varietyLabel}
        control={variety}
        lock={lock}
        fieldRef={varietyRef}
      >
        <TextField
          ref={varietyRef}
          label={varietyLabel}
          type="text"
          value={variety.value}
          hint={lock?.reason ?? cropValueHint(variety)}
          error={variety.error?.message}
          footer={undoFor?.(variety)}
          {...controlLockOf(lock)}
          onChange={variety.onChange}
        />
      </CropErasableField>
      <CropErasableField
        label={notesLabel}
        control={notes}
        lock={lock}
        fieldRef={notesRef}
      >
        <TextArea
          ref={notesRef}
          label={notesLabel}
          value={notes.value}
          hint={lock?.reason ?? cropValueHint(notes)}
          error={notes.error?.message}
          footer={undoFor?.(notes)}
          {...controlLockOf(lock)}
          onChange={notes.onChange}
        />
      </CropErasableField>
    </>
  );
}
