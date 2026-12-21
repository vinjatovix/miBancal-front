import { useId, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import Select from '../../../../shared/components/Select/Select';
import { describedBy } from '../../../../shared/utils/describedBy';
import {
  cropGroupText,
  plantOptionText
} from '../../utils/cultivationLogTexts';
import type { LogCropGroup } from '../../utils/logGarden';

import './logCropPicker.css';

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

interface PickerError {
  readonly id: string;
  readonly text?: string;
}

function PickerErrorText({ id, text }: PickerError) {
  if (!text) return null;
  return (
    <p id={id} role="alert" className="log-crop-picker__error">
      {text}
    </p>
  );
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
  const cropId = useId();
  const cropErrorId = useId();
  const plantId = useId();
  const plantHintId = useId();
  const plantErrorId = useId();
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
      <div className="log-crop-picker__field">
        <label htmlFor={cropId} className="log-crop-picker__label">
          {t('cultivationLog.picker.crop')}
        </label>
        <Select
          id={cropId}
          value={chosenGroup?.key ?? value}
          placeholder={
            isLoading ? t('cultivationLog.entry.loading') : placeholder
          }
          disabled={isLoading}
          isInvalid={cropError !== undefined}
          aria-describedby={describedBy(cropError && cropErrorId)}
          onChange={(event) => chooseGroup(event.target.value)}
        >
          {isUnlisted && <option value={value}>{unlistedLabel}</option>}
          {sections.map((section) => (
            <optgroup key={section.label} label={section.label}>
              {section.groups.map((group) => (
                <option key={group.key} value={group.key}>
                  {cropGroupText(
                    group,
                    today,
                    bedNames?.get(group.bedId)?.name
                  )}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
        <PickerErrorText id={cropErrorId} text={cropError} />
      </div>
      {asksForPlant && (
        <div className="log-crop-picker__field">
          <label htmlFor={plantId} className="log-crop-picker__label">
            {t('cultivationLog.picker.plant')}
          </label>
          <Select
            id={plantId}
            value={value}
            placeholder={t('cultivationLog.picker.choose')}
            options={chosenGroup.crops.map((crop, index) => ({
              value: crop.id,
              label: plantOptionText(crop, index + 1, today)
            }))}
            isInvalid={error !== undefined}
            aria-describedby={describedBy(
              plantHint && plantHintId,
              error && plantErrorId
            )}
            onChange={(event) => choosePlant(event.target.value)}
          />
          {plantHint && (
            <p id={plantHintId} className="log-crop-picker__hint">
              {plantHint}
            </p>
          )}
          <PickerErrorText id={plantErrorId} text={missingPlantError} />
        </div>
      )}
    </>
  );
}
