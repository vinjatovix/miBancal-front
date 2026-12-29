import type { JSX, ReactNode } from 'react';

import Button from '../../../../shared/components/Button/Button';
import Notice from '../../../../shared/components/Notice/Notice';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import type { SelectOption } from '../../../../shared/components/Select/Select';

export interface JournalPlaceBedProps {
  readonly label: string;
  readonly value: string;
  readonly options: readonly SelectOption[];
  readonly placeholder?: string;
  readonly disabled?: boolean;
  readonly error?: string;
  readonly footer?: ReactNode;
  readonly onChange: (bedId: string) => void;
}

export interface JournalPlaceNoCropsProps {
  readonly show: boolean;
  readonly text: string;
  readonly actionLabel: string;
  readonly onAction: () => void;
}

export interface JournalPlaceFieldsProps {
  readonly bed: JournalPlaceBedProps;
  readonly noCropsNotice?: JournalPlaceNoCropsProps;
  readonly cropField?: ReactNode;
  readonly plantField?: ReactNode;
  readonly footer?: ReactNode;
}

export default function JournalPlaceFields({
  bed,
  noCropsNotice,
  cropField,
  plantField,
  footer
}: JournalPlaceFieldsProps): JSX.Element {
  return (
    <>
      <SelectField
        density="compact"
        label={bed.label}
        value={bed.value}
        options={bed.options}
        placeholder={bed.placeholder}
        disabled={bed.disabled}
        error={bed.error}
        footer={bed.footer}
        onChange={bed.onChange}
      />
      {noCropsNotice?.show && (
        <Notice density="compact" text={noCropsNotice.text}>
          <Button
            variant="secondary"
            size="sm"
            onClick={noCropsNotice.onAction}
          >
            {noCropsNotice.actionLabel}
          </Button>
        </Notice>
      )}
      {!noCropsNotice?.show && cropField}
      {!noCropsNotice?.show && plantField}
      {footer}
    </>
  );
}
