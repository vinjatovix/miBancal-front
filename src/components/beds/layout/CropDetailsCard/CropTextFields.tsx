import type { JSX, ReactNode, RefObject } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import TextArea from '../../../../shared/components/TextArea/TextArea';
import TextField from '../../../../shared/components/TextField/TextField';
import CropEraseAllButton from './CropEraseAllButton';
import type { CropTextControl, UndoFor } from './cropDetailsTypes';
import { controlLockOf, type CropFieldLock } from './cropFieldLock';
import { useErrorFocus } from './useErrorFocus';

interface CropTextFieldsProps {
  readonly variety: CropTextControl;
  readonly notes: CropTextControl;
  readonly lock: CropFieldLock | undefined;
  readonly undoFor?: UndoFor;
}

interface ErasableFieldProps {
  readonly label: string;
  readonly control: CropTextControl;
  readonly lock: CropFieldLock | undefined;
  readonly fieldRef: RefObject<HTMLElement | null>;
  readonly children: ReactNode;
}

function ErasableField({
  label,
  control: { isMixed, eraseAll },
  lock,
  fieldRef,
  children
}: ErasableFieldProps): JSX.Element {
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

function valueHint({ isMixed, eraseAll }: CropTextControl): string | undefined {
  if (eraseAll?.isPending) return t('cropDetails.eraseAll.pending');
  return isMixed ? t('cropDetails.mixed') : undefined;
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
      <ErasableField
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
          hint={lock?.reason ?? valueHint(variety)}
          error={variety.error?.message}
          footer={undoFor?.(variety)}
          {...controlLockOf(lock)}
          onChange={variety.onChange}
        />
      </ErasableField>
      <ErasableField
        label={notesLabel}
        control={notes}
        lock={lock}
        fieldRef={notesRef}
      >
        <TextArea
          ref={notesRef}
          label={notesLabel}
          value={notes.value}
          hint={lock?.reason ?? valueHint(notes)}
          error={notes.error?.message}
          footer={undoFor?.(notes)}
          {...controlLockOf(lock)}
          onChange={notes.onChange}
        />
      </ErasableField>
    </>
  );
}
