import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Select from '../../../../shared/components/Select/Select';
import type {
  BedOption,
  CropGroup
} from '../../../../shared/utils/gardenLookup';
import { describedBy } from '../../../../shared/utils/describedBy';
import type {
  ReminderFormErrors,
  ReminderFormValues
} from '../../utils/reminderForm';
import {
  bedOptionLabel,
  cropGroupLabel,
  plantOptionLabel
} from '../../utils/reminderTexts';
import ReminderFieldError from './ReminderFieldError';

export interface ReminderTargetFieldsProps {
  readonly values: ReminderFormValues;
  readonly errors: ReminderFormErrors;
  readonly beds: readonly BedOption[];
  readonly cropGroups: readonly CropGroup[];
  readonly today: string;
  readonly sharedError?: unknown;
  readonly onRetryShared?: () => void;
  readonly onBedChange: (bedId: string) => void;
  readonly onCropChange: (cropKey: string) => void;
  readonly onPlantChange: (plantInstanceId: string) => void;
  readonly onPlanForBed: () => void;
}

export default function ReminderTargetFields({
  values,
  errors,
  beds,
  cropGroups,
  today,
  sharedError,
  onRetryShared,
  onBedChange,
  onCropChange,
  onPlantChange,
  onPlanForBed
}: ReminderTargetFieldsProps) {
  const bedId = useId();
  const bedErrorId = useId();
  const cropId = useId();
  const cropErrorId = useId();
  const plantId = useId();
  const plantHintId = useId();
  const plantErrorId = useId();
  const wantsCrop = values.target === 'crop' || values.target === 'plant';
  const hasNoLivingCrops =
    wantsCrop && values.bedId !== '' && cropGroups.length === 0;
  const chosenGroup = cropGroups.find((group) => group.key === values.cropKey);
  const showPlant = values.target === 'plant' && chosenGroup !== undefined;

  return (
    <>
      <div className="reminder-form__field">
        <label htmlFor={bedId} className="reminder-form__label">
          {t('reminder.form.bed')}
        </label>
        <Select
          id={bedId}
          value={values.bedId}
          placeholder={t('reminder.form.choose')}
          options={beds.map((bed) => ({
            value: bed.id,
            label: bedOptionLabel(bed)
          }))}
          isInvalid={errors.bedId !== undefined}
          aria-describedby={errors.bedId ? bedErrorId : undefined}
          onChange={(event) => onBedChange(event.target.value)}
        />
        <ReminderFieldError
          id={bedErrorId}
          field="bedId"
          error={errors.bedId}
        />
        {Boolean(sharedError) && onRetryShared && (
          <div className="reminder-form__notice">
            <p className="reminder-form__hint">
              {t('journal.sharing.loadError')}
            </p>
            <Button variant="secondary" size="sm" onClick={onRetryShared}>
              {t('errors.actions.retry')}
            </Button>
          </div>
        )}
      </div>
      {hasNoLivingCrops && (
        <div className="reminder-form__notice">
          <p className="reminder-form__hint">
            {t('reminder.form.noLivingCrops')}
          </p>
          <Button variant="secondary" size="sm" onClick={onPlanForBed}>
            {t('reminder.form.planForBed')}
          </Button>
        </div>
      )}
      {wantsCrop && !hasNoLivingCrops && (
        <div className="reminder-form__field">
          <label htmlFor={cropId} className="reminder-form__label">
            {t('reminder.form.crop')}
          </label>
          <Select
            id={cropId}
            value={values.cropKey}
            placeholder={t('reminder.form.choose')}
            options={cropGroups.map((group) => ({
              value: group.key,
              label: cropGroupLabel(group)
            }))}
            isInvalid={errors.cropKey !== undefined}
            aria-describedby={errors.cropKey ? cropErrorId : undefined}
            onChange={(event) => onCropChange(event.target.value)}
          />
          <ReminderFieldError
            id={cropErrorId}
            field="cropKey"
            error={errors.cropKey}
          />
        </div>
      )}
      {showPlant && (
        <div className="reminder-form__field">
          <label htmlFor={plantId} className="reminder-form__label">
            {t('reminder.form.plant')}
          </label>
          <Select
            id={plantId}
            value={values.plantInstanceId}
            placeholder={t('reminder.form.choose')}
            options={chosenGroup.crops.map((crop, index) => ({
              value: crop.id,
              label: plantOptionLabel(crop, index + 1, today)
            }))}
            isInvalid={errors.plantInstanceId !== undefined}
            aria-describedby={describedBy(
              plantHintId,
              errors.plantInstanceId !== undefined && plantErrorId
            )}
            onChange={(event) => onPlantChange(event.target.value)}
          />
          <p id={plantHintId} className="reminder-form__hint">
            {t('reminder.form.plantHint')}
          </p>
          <ReminderFieldError
            id={plantErrorId}
            field="plantInstanceId"
            error={errors.plantInstanceId}
          />
        </div>
      )}
    </>
  );
}
