import type { ReactElement } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { useLocationOptions } from '../../../pages/beds/hooks/useLocationOptions';
import {
  haveSameOwner,
  isSharedWithMe
} from '../../../shared/utils/locationAccess';
import type { Location } from '../../../types/Location/Location';

export interface BedEditLocationFieldProps {
  readonly currentLocationId: string | null;
  readonly value: string;
  readonly error?: string;
  readonly onChange: (value: string) => void;
}

function sameOwnerLocations(
  locations: readonly Location[],
  currentLocationId: string | null
): readonly Location[] {
  if (currentLocationId === null) {
    return locations.filter((location) => !isSharedWithMe(location));
  }
  const current = locations.find(({ id }) => id === currentLocationId);
  return current
    ? locations.filter((location) => haveSameOwner(location, current))
    : locations;
}

export default function BedEditLocationField({
  currentLocationId,
  value,
  error,
  onChange
}: BedEditLocationFieldProps): ReactElement {
  const locations = sameOwnerLocations(useLocationOptions(), currentLocationId);
  const errorId = 'bed-edit-location-error';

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
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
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
        <span
          id={errorId}
          className="bed-create-drawer__error-text"
          role="alert"
        >
          {t(error as I18nKey)}
        </span>
      )}
    </div>
  );
}
