import type { ReactElement } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { useLocationOptions } from '../../../pages/beds/hooks/useLocationOptions';

export interface BedEditLocationFieldProps {
  readonly value: string;
  readonly error?: string;
  readonly onChange: (value: string) => void;
}

export default function BedEditLocationField({
  value,
  error,
  onChange
}: BedEditLocationFieldProps): ReactElement {
  const locations = useLocationOptions();

  return (
    <div className="bed-create-drawer__field">
      <label htmlFor="bed-edit-location" className="bed-create-drawer__label">
        {t('bed.form.location_label')}
      </label>
      <select
        id="bed-edit-location"
        className={`bed-create-drawer__select ${
          error ? 'bed-create-drawer__select--error' : ''
        }`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{t('bed.form.location_select_placeholder')}</option>
        {locations.map((location) => (
          <option key={location.id} value={location.id}>
            {location.name}
          </option>
        ))}
      </select>
      {error && (
        <span className="bed-create-drawer__error-text">
          {t(error as I18nKey)}
        </span>
      )}
    </div>
  );
}
