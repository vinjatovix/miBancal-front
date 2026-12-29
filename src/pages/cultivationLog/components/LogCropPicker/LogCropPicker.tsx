import { useState } from 'react';

import { t } from '../../../../i18n/core/t';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import {
  cropGroupText,
  plantOptionText
} from '../../utils/cultivationLogTexts';
import type { LogCropGroup } from '../../utils/logGarden';

export interface LogCropPickerProps {
  readonly activeGroups: readonly LogCropGroup[];
  readonly retiredGroups: readonly LogCropGroup[];
  readonly value: string;
  readonly today: string;
  readonly placeholder: string;
  readonly unlistedLabel?: string;
  readonly plantHint?: string;
  readonly error?: string;
  readonly isLoading?: boolean;
  readonly bedNames?: ReadonlyMap<string, { readonly name: string }>;
  readonly onChange: (plantInstanceId: string) => void;
}

export default function LogCropPicker({
  activeGroups,
  retiredGroups,
  value,
  today,
  placeholder,
  unlistedLabel,
  plantHint,
  error,
  isLoading = false,
  bedNames,
  onChange
}: LogCropPickerProps) {
  const [openGroupKey, setOpenGroupKey] = useState('');

  const groups = [...activeGroups, ...retiredGroups];
  const chosenGroup = groups.find((group) =>
    value === ''
      ? group.key === openGroupKey
      : group.crops.some((crop) => crop.id === value)
  );
  const asksForPlant =
    chosenGroup !== undefined && chosenGroup.crops.length > 1;
  const isUnlisted = value !== '' && chosenGroup === undefined;
  const cropError = asksForPlant ? undefined : error;
  const missingPlantError =
    error && value === ''
      ? t('cultivationLog.form.errors.plantInstanceGroup')
      : error;

  function chooseGroup(key: string): void {
    const group = groups.find((candidate) => candidate.key === key);
    const isSingle = group?.crops.length === 1;
    setOpenGroupKey(isSingle ? '' : key);
    onChange(isSingle ? group.crops[0].id : '');
  }

  function choosePlant(plantInstanceId: string): void {
    setOpenGroupKey(plantInstanceId === '' ? (chosenGroup?.key ?? '') : '');
    onChange(plantInstanceId);
  }

  const sections = [
    { label: t('cultivationLog.picker.active'), groups: activeGroups },
    { label: t('cultivationLog.picker.retired'), groups: retiredGroups }
  ].filter((section) => section.groups.length > 0);

  return (
    <>
      <SelectField
        density="compact"
        label={t('cultivationLog.picker.crop')}
        value={chosenGroup?.key ?? value}
        placeholder={
          isLoading ? t('cultivationLog.entry.loading') : placeholder
        }
        disabled={isLoading}
        error={cropError}
        onChange={chooseGroup}
      >
        {isUnlisted && <option value={value}>{unlistedLabel}</option>}
        {sections.map((section) => (
          <optgroup key={section.label} label={section.label}>
            {section.groups.map((group) => (
              <option key={group.key} value={group.key}>
                {cropGroupText(group, today, bedNames?.get(group.bedId)?.name)}
              </option>
            ))}
          </optgroup>
        ))}
      </SelectField>
      {asksForPlant && (
        <SelectField
          density="compact"
          label={t('cultivationLog.picker.plant')}
          value={value}
          placeholder={t('cultivationLog.picker.choose')}
          options={chosenGroup.crops.map((crop, index) => ({
            value: crop.id,
            label: plantOptionText(crop, index + 1, today)
          }))}
          hint={plantHint}
          error={missingPlantError}
          onChange={choosePlant}
        />
      )}
    </>
  );
}
