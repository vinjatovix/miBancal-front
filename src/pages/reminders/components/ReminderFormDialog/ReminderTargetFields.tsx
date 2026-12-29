import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import Notice from '../../../../shared/components/Notice/Notice';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import type {
  BedOption,
  CropGroup
} from '../../../../shared/utils/gardenLookup';
import type { ReminderFormValues } from '../../utils/reminderForm';
import type { ReminderFormErrorTexts } from '../../utils/reminderFormTexts';
import {
  bedOptionLabel,
  cropGroupLabel,
  plantOptionLabel
} from '../../utils/reminderTexts';

export interface ReminderTargetFieldsProps {
  readonly values: ReminderFormValues;
  readonly errors: ReminderFormErrorTexts;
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
  const wantsCrop = values.target === 'crop' || values.target === 'plant';
  const hasNoLivingCrops =
    wantsCrop && values.bedId !== '' && cropGroups.length === 0;
  const chosenGroup = cropGroups.find((group) => group.key === values.cropKey);
  const showPlant = values.target === 'plant' && chosenGroup !== undefined;

  return (
    <>
      <SelectField
        density="compact"
        label={t('reminder.form.bed')}
        value={values.bedId}
        placeholder={t('reminder.form.choose')}
        options={beds.map((bed) => ({
          value: bed.id,
          label: bedOptionLabel(bed)
        }))}
        error={errors.bedId}
        footer={
          <LoadErrorNotice
            error={sharedError}
            text={t('journal.sharing.loadError')}
            onRetry={onRetryShared}
          />
        }
        onChange={onBedChange}
      />
      {hasNoLivingCrops && (
        <Notice density="compact" text={t('reminder.form.noLivingCrops')}>
          <Button variant="secondary" size="sm" onClick={onPlanForBed}>
            {t('reminder.form.planForBed')}
          </Button>
        </Notice>
      )}
      {wantsCrop && !hasNoLivingCrops && (
        <SelectField
          density="compact"
          label={t('reminder.form.crop')}
          value={values.cropKey}
          placeholder={t('reminder.form.choose')}
          options={cropGroups.map((group) => ({
            value: group.key,
            label: cropGroupLabel(group)
          }))}
          error={errors.cropKey}
          onChange={onCropChange}
        />
      )}
      {showPlant && (
        <SelectField
          density="compact"
          label={t('reminder.form.plant')}
          value={values.plantInstanceId}
          placeholder={t('reminder.form.choose')}
          options={chosenGroup.crops.map((crop, index) => ({
            value: crop.id,
            label: plantOptionLabel(crop, index + 1, today)
          }))}
          hint={t('reminder.form.plantHint')}
          error={errors.plantInstanceId}
          onChange={onPlantChange}
        />
      )}
    </>
  );
}
