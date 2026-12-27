import type { JSX, ReactNode } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import TextArea from '../../../../shared/components/TextArea/TextArea';
import TextField from '../../../../shared/components/TextField/TextField';
import CropEraseAllButton from './CropEraseAllButton';
import type { CropTextControl } from './cropDetailsTypes';
import { useErrorFocus } from './useErrorFocus';

interface CropTextFieldsProps {
  readonly variety: CropTextControl;
  readonly notes: CropTextControl;
  readonly lockReason: string | undefined;
}

interface ErasableFieldProps {
  readonly label: string;
  readonly control: CropTextControl;
  readonly disabled: boolean;
  readonly children: ReactNode;
}

function ErasableField({
  label,
  control: { isMixed, eraseAll },
  disabled,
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
          disabled={disabled}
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
  lockReason
}: CropTextFieldsProps): JSX.Element {
  const varietyRef = useErrorFocus<HTMLInputElement>(variety.error);
  const notesRef = useErrorFocus<HTMLTextAreaElement>(notes.error);
  const varietyLabel = t('cropDetails.variety.label');
  const notesLabel = t('cropDetails.notes.label');
  const isLocked = lockReason !== undefined;

  return (
    <>
      <ErasableField label={varietyLabel} control={variety} disabled={isLocked}>
        <TextField
          ref={varietyRef}
          label={varietyLabel}
          type="text"
          value={variety.value}
          hint={lockReason ?? valueHint(variety)}
          error={variety.error?.message}
          disabled={isLocked}
          onChange={variety.onChange}
        />
      </ErasableField>
      <ErasableField label={notesLabel} control={notes} disabled={isLocked}>
        <TextArea
          ref={notesRef}
          label={notesLabel}
          value={notes.value}
          hint={lockReason ?? valueHint(notes)}
          error={notes.error?.message}
          disabled={isLocked}
          onChange={notes.onChange}
        />
      </ErasableField>
    </>
  );
}
