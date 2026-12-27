import { useId, type JSX, type RefObject } from 'react';

import { t } from '../../../i18n/core/t';

export interface CropReasonOption<R extends string> {
  readonly value: R;
  readonly label: string;
}

export interface CropReasonFieldProps<R extends string> {
  readonly legend: string;
  readonly options: readonly CropReasonOption<R>[];
  readonly reason: R | null;
  readonly hasError: boolean;
  readonly firstRadioRef: RefObject<HTMLInputElement | null>;
  readonly onChange: (reason: R) => void;
}

export default function CropReasonField<R extends string>({
  legend,
  options,
  reason,
  hasError,
  firstRadioRef,
  onChange
}: CropReasonFieldProps<R>): JSX.Element {
  const name = useId();
  const errorId = useId();
  return (
    <fieldset
      className="crop-retirement-dialog__reasons"
      role="radiogroup"
      aria-invalid={hasError || undefined}
      aria-describedby={hasError ? errorId : undefined}
    >
      <legend className="crop-retirement-dialog__legend">{legend}</legend>
      {options.map(({ value, label }, index) => (
        <label key={value} className="crop-retirement-dialog__option">
          <input
            ref={index === 0 ? firstRadioRef : undefined}
            className="crop-retirement-dialog__radio"
            type="radio"
            name={name}
            value={value}
            checked={reason === value}
            onChange={() => onChange(value)}
          />
          <span>{label}</span>
        </label>
      ))}
      {hasError && (
        <p id={errorId} role="alert" className="crop-retirement-dialog__error">
          {t('bed.layout.retire_reason_required')}
        </p>
      )}
    </fieldset>
  );
}
