import { t } from '../../../../i18n/core/t';
import type { ReminderDialogState } from '../../hooks/useReminderDialog';
import type { GardenLookup } from '../../hooks/useReminderGardenLookup';
import type { CropGroup } from '../../../../shared/utils/gardenLookup';
import type {
  ReminderFormErrors,
  ReminderFormValues,
  ReminderSelectionTarget,
  ReminderTargetChoice
} from '../../utils/reminderForm';
import {
  plantSetLabel,
  reminderCropsText,
  reminderTargetText,
  resolveReminderCrops
} from '../../utils/reminderTexts';
import type { ReminderView } from '../../utils/reminderView';
import ReminderFixedTarget from './ReminderFixedTarget';
import ReminderTargetChoiceField from './ReminderTargetChoiceField';
import ReminderTargetFields from './ReminderTargetFields';

export type ReminderFormLookup = Pick<
  GardenLookup,
  'beds' | 'bedsById' | 'cropsById' | 'livingCropGroupsByBed'
> &
  Partial<Pick<GardenLookup, 'sharedError' | 'retryShared'>>;

export interface ReminderTargetHandlers {
  readonly onTargetChange: (target: ReminderTargetChoice) => void;
  readonly onBedChange: (bedId: string) => void;
  readonly onCropChange: (cropKey: string) => void;
  readonly onPlantChange: (plantInstanceId: string) => void;
  readonly onPlanForBed: () => void;
}

export interface ReminderDialogTargetProps {
  readonly dialog: ReminderDialogState;
  readonly values: ReminderFormValues;
  readonly errors: ReminderFormErrors;
  readonly lookup: ReminderFormLookup;
  readonly cropGroups: readonly CropGroup[];
  readonly today: string;
  readonly handlers: ReminderTargetHandlers;
}

function skippedNote(skippedCount: number): string | undefined {
  if (skippedCount === 0) return undefined;
  return skippedCount === 1
    ? t('reminder.form.skippedOne')
    : t('reminder.form.skippedMany', { count: String(skippedCount) });
}

function ViewTarget({
  view,
  lookup,
  today
}: {
  readonly view: ReminderView;
  readonly lookup: ReminderFormLookup;
  readonly today: string;
}) {
  const crops = resolveReminderCrops(view.plantInstanceIds, lookup.cropsById);
  return (
    <ReminderFixedTarget
      target={reminderTargetText(view, crops)}
      bedName={lookup.bedsById.get(view.bedId)?.name}
      plants={
        view.scope === 'crops'
          ? {
              count: view.plantInstanceIds.length,
              text: reminderCropsText(view, crops, today)
            }
          : undefined
      }
    />
  );
}

function SelectionTarget({
  selection,
  errors
}: {
  readonly selection: ReminderSelectionTarget;
  readonly errors: ReminderFormErrors;
}) {
  const count = selection.plantInstanceIds.length;
  return (
    <ReminderFixedTarget
      bedName={selection.bedName}
      plants={{ count, text: plantSetLabel(selection.plantNames, count) }}
      note={skippedNote(selection.skippedCount)}
      error={errors.cropKey}
    />
  );
}

export default function ReminderDialogTarget({
  dialog,
  values,
  errors,
  lookup,
  cropGroups,
  today,
  handlers
}: ReminderDialogTargetProps) {
  if (dialog.kind === 'edit') {
    return <ViewTarget view={dialog.view} lookup={lookup} today={today} />;
  }
  if (dialog.kind === 'selection') {
    return <SelectionTarget selection={dialog.selection} errors={errors} />;
  }
  return (
    <>
      <ReminderTargetChoiceField
        target={values.target === 'selection' ? 'bed' : values.target}
        onChange={handlers.onTargetChange}
      />
      <ReminderTargetFields
        values={values}
        errors={errors}
        beds={lookup.beds}
        cropGroups={cropGroups}
        today={today}
        sharedError={lookup.sharedError}
        onRetryShared={lookup.retryShared}
        onBedChange={handlers.onBedChange}
        onCropChange={handlers.onCropChange}
        onPlantChange={handlers.onPlantChange}
        onPlanForBed={handlers.onPlanForBed}
      />
    </>
  );
}
