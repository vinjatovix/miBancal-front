import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import Select from '../../../../shared/components/Select/Select';
import {
  isLocationPermission,
  LOCATION_PERMISSIONS,
  type LocationPermission
} from '../../../../types/Location/Location';

import './journalGardenFilter.css';

export interface JournalGardenFilterProps {
  readonly permission?: LocationPermission;
  readonly onChange: (permission: LocationPermission | undefined) => void;
}

export default function JournalGardenFilter({
  permission,
  onChange
}: JournalGardenFilterProps) {
  const selectId = useId();

  return (
    <div className="journal-garden-filter">
      <label htmlFor={selectId} className="journal-garden-filter__label">
        {t('journal.gardenFilter.label')}
      </label>
      <Select
        id={selectId}
        value={permission ?? ''}
        placeholder={t('journal.gardenFilter.all')}
        options={[
          {
            value: LOCATION_PERMISSIONS.owner,
            label: t('journal.gardenFilter.own')
          },
          {
            value: LOCATION_PERMISSIONS.editor,
            label: t('journal.gardenFilter.shared')
          }
        ]}
        onChange={({ target: { value } }) =>
          onChange(isLocationPermission(value) ? value : undefined)
        }
      />
    </div>
  );
}
