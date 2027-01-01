import { t } from '../../../../i18n/core/t';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import JournalPlaceFields from '../../../journal/components/JournalPlaceFields/JournalPlaceFields';
import type {
  BedOption,
  CropGroup
} from '../../../../shared/utils/gardenLookup';
import type { ReminderFormValues } from '../../utils/reminderFormValues';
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
    <JournalPlaceFields
      bed={{
        label: t('reminder.form.bed'),
        value: values.bedId,
        placeholder: t('reminder.form.choose'),
        options: beds.map((bed) => ({
          value: bed.id,
          label: bedOptionLabel(bed)
        })),
        error: errors.bedId,
        footer: (
          <LoadErrorNotice
            error={sharedError}
            text={t('journal.sharing.loadError')}
            onRetry={onRetryShared}
          />
        ),
        onChange: onBedChange
      }}
      noCropsNotice={{
        show: hasNoLivingCrops,
        text: t('reminder.form.noLivingCrops'),
        actionLabel: t('reminder.form.planForBed'),
        onAction: onPlanForBed
      }}
      cropField={
        wantsCrop && (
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
        )
      }
      plantField={
        showPlant && (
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
        )
      }
    />
  );
}
