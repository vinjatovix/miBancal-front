import type { ReactElement } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';

export interface BedEditFieldProps {
  readonly id: string;
  readonly type: 'text' | 'number';
  readonly labelKey: I18nKey;
  readonly placeholderKey: I18nKey;
  readonly value: string;
  readonly error?: string;
  readonly onChange: (value: string) => void;
}

export default function BedEditField({
  id,
  type,
  labelKey,
  placeholderKey,
  value,
  error,
  onChange
}: BedEditFieldProps): ReactElement {
  const errorId = `${id}-error`;
  return (
    <div className="bed-create-drawer__field">
      <label htmlFor={id} className="bed-create-drawer__label">
        {t(labelKey)}
      </label>
      <input
        id={id}
        type={type}
        step={type === 'number' ? 'any' : undefined}
        className={`bed-create-drawer__input ${
          error ? 'bed-create-drawer__input--error' : ''
        }`}
        placeholder={t(placeholderKey)}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <span id={errorId} className="bed-create-drawer__error-text">
          {t(error as I18nKey)}
        </span>
      )}
    </div>
  );
}
