import { t } from '../../../../i18n/core/t';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import {
  isLocationPermission,
  LOCATION_PERMISSIONS,
  type LocationPermission
} from '../../../../types/Location/Location';

export interface JournalGardenFilterProps {
  readonly permission?: LocationPermission;
  readonly onChange: (permission: LocationPermission | undefined) => void;
}

export default function JournalGardenFilter({
  permission,
  onChange
}: JournalGardenFilterProps) {
  return (
    <SelectField
      density="compact"
      label={t('journal.gardenFilter.label')}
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
      onChange={(value) =>
        onChange(isLocationPermission(value) ? value : undefined)
      }
    />
  );
}
