import { useState } from 'react';

import { t } from '../../../../i18n/core/t';
import FormDialog from '../../../../shared/components/FormDialog/FormDialog';
import { useToastActions } from '../../../../shared/toast/useToast';
import type { Reminder } from '../../../../types/Reminder/Reminder';
import type { ReminderDialogState } from '../../hooks/useReminderDialog';
import { useReminderMutations } from '../../hooks/useReminderMutations';
import type { CropGroup } from '../../../../shared/utils/gardenLookup';
import {
  validateReminderForm,
  type ReminderFormErrors,
  type ReminderFormField,
  type ReminderFormMode
} from '../../utils/reminderForm';
import {
  REMINDER_TARGETS,
  initialReminderFormValues,
  reminderFormValuesFromView,
  withBed,
  withCrop,
  withTarget,
  type ReminderFormValues
} from '../../utils/reminderFormValues';
import {
  reminderFormErrorTexts,
  typeLockText
} from '../../utils/reminderFormTexts';
import ReminderDialogTarget, {
  type ReminderFormLookup,
  type ReminderTargetHandlers
} from './ReminderDialogTarget';
import {
  handleReminderEditError,
  submitReminderCreate
} from './reminderFormSubmit';
import ReminderTaskFields from './ReminderTaskFields';

export interface ReminderFormDialogProps {
  readonly dialog: ReminderDialogState;
  readonly lookup?: ReminderFormLookup;
  readonly today: string;
  readonly onClose: () => void;
  readonly onSaved: (reminder: Reminder, kind: 'create' | 'edit') => void;
  readonly onGardenChanged?: () => void;
}

const NO_GROUPS: readonly CropGroup[] = [];

const EMPTY_LOOKUP: ReminderFormLookup = {
  beds: [],
  bedsById: new Map(),
  cropsById: new Map(),
  livingCropGroupsByBed: new Map()
};

function initialValues(
  dialog: ReminderDialogState,
  today: string
): ReminderFormValues {
  switch (dialog.kind) {
    case 'edit':
      return reminderFormValuesFromView(dialog.view);
    case 'selection':
      return initialReminderFormValues(today, dialog.selection);
    case 'create':
      return initialReminderFormValues(today);
  }
}

function withoutErrors(
  errors: ReminderFormErrors,
  fields: readonly ReminderFormField[]
): ReminderFormErrors {
  return Object.fromEntries(
    Object.entries(errors).filter(([field]) =>
      fields.every((cleared) => cleared !== field)
    )
  );
}

export default function ReminderFormDialog({
  dialog,
  lookup = EMPTY_LOOKUP,
  today,
  onClose,
  onSaved,
  onGardenChanged
}: ReminderFormDialogProps) {
  const [createId] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState(() => initialValues(dialog, today));
  const [errors, setErrors] = useState<ReminderFormErrors>({});
  const [focusRequest, setFocusRequest] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const { create, update } = useReminderMutations();
  const { showErrorToast } = useToastActions();
  const view = dialog.kind === 'edit' ? dialog.view : undefined;
  const cropGroups =
    lookup.livingCropGroupsByBed.get(values.bedId) ?? NO_GROUPS;
  const mode: ReminderFormMode = view
    ? { kind: 'edit', view }
    : { kind: 'create', id: createId, cropGroups };

  function change(
    next: ReminderFormValues,
    fields: readonly ReminderFormField[]
  ) {
    setValues(next);
    setErrors((current) => withoutErrors(current, fields));
  }

  const handlers: ReminderTargetHandlers = {
    onTargetChange: (target) =>
      change(withTarget(values, target), ['cropKey', 'plantInstanceId']),
    onBedChange: (bedId) =>
      change(withBed(values, bedId), ['bedId', 'cropKey', 'plantInstanceId']),
    onCropChange: (cropKey) =>
      change(withCrop(values, cropKey), ['cropKey', 'plantInstanceId']),
    onPlantChange: (plantInstanceId) =>
      change({ ...values, plantInstanceId }, ['plantInstanceId']),
    onPlanForBed: () =>
      change(withTarget(values, REMINDER_TARGETS.bed), [
        'cropKey',
        'plantInstanceId'
      ])
  };

  async function submit() {
    const result = validateReminderForm(values, mode);
    if (!result.ok) {
      setErrors(result.errors);
      setFocusRequest((count) => count + 1);
      return;
    }
    if (result.kind === 'unchanged') {
      onClose();
      return;
    }
    setIsSaving(true);
    try {
      if (result.kind === 'create') {
        const saved = await submitReminderCreate({
          target: values.target,
          request: result.request,
          create,
          setErrors,
          setFocusRequest,
          showErrorToast,
          onGardenChanged
        });
        if (saved) onSaved(saved, 'create');
      } else if (mode.kind === 'edit') {
        const saved = await update(mode.view, result.request);
        onSaved(saved, 'edit');
      }
    } catch (error) {
      if (mode.kind === 'edit') {
        handleReminderEditError(error, onClose, showErrorToast);
      } else {
        showErrorToast(error, t('reminder.toast.saveError'));
      }
    } finally {
      setIsSaving(false);
    }
  }

  const errorTexts = reminderFormErrorTexts(errors);

  return (
    <FormDialog
      title={t(view ? 'reminder.form.editTitle' : 'reminder.form.createTitle')}
      submitText={t(view ? 'common.save_changes' : 'common.save')}
      cancelText={t('common.cancel')}
      isSaving={isSaving}
      errorFocusRequest={focusRequest}
      onSubmit={() => void submit()}
      onClose={onClose}
    >
      <ReminderDialogTarget
        dialog={dialog}
        values={values}
        errors={errorTexts}
        lookup={lookup}
        cropGroups={cropGroups}
        today={today}
        handlers={handlers}
      />
      <ReminderTaskFields
        values={values}
        errors={errorTexts}
        typeLockText={view?.isTypeLocked ? typeLockText(view) : undefined}
        onTypeChange={(type) => change({ ...values, type }, ['type'])}
        onDayChange={(scheduledDate) =>
          change({ ...values, scheduledDate }, ['scheduledDate'])
        }
        onNotesChange={(notes) => change({ ...values, notes }, ['notes'])}
      />
    </FormDialog>
  );
}
