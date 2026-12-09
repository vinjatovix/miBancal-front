import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';
import { useToastActions } from '../../../../shared/toast/useToast';
import type { Reminder } from '../../../../types/Reminder/Reminder';
import type { ReminderDialogState } from '../../hooks/useReminderDialog';
import { useReminderMutations } from '../../hooks/useReminderMutations';
import type { CropGroup } from '../../utils/gardenLookup';
import {
  initialReminderFormValues,
  reminderFormValuesFromView,
  validateReminderForm,
  withBed,
  withCrop,
  withTarget,
  type ReminderFormErrors,
  type ReminderFormField,
  type ReminderFormMode,
  type ReminderFormValues
} from '../../utils/reminderForm';
import { typeLockText } from '../../utils/reminderFormTexts';
import ReminderDialogTarget, {
  type ReminderFormLookup,
  type ReminderTargetHandlers
} from './ReminderDialogTarget';
import {
  handleReminderEditError,
  submitReminderCreate
} from './reminderFormSubmit';
import ReminderTaskFields from './ReminderTaskFields';

import './reminderFormDialog.css';

export type { ReminderFormLookup };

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
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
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

  useEffect(() => {
    if (focusRequest === 0) return;
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus();
  }, [focusRequest]);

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
      change(withTarget(values, 'bed'), ['cropKey', 'plantInstanceId'])
  };

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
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

  return (
    <Modal
      isOpen
      onClose={onClose}
      preventClose={isSaving}
      className="reminder-form-dialog"
      overlayClassName="reminder-form-dialog__overlay"
      title={t(view ? 'reminder.form.editTitle' : 'reminder.form.createTitle')}
      footer={
        <div className="reminder-form__actions">
          <Button variant="neutral" onClick={onClose} disabled={isSaving}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={isSaving}
            aria-busy={isSaving || undefined}
          >
            {t(view ? 'common.save_changes' : 'common.save')}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        ref={formRef}
        className="reminder-form"
        noValidate
        onSubmit={(event) => void submit(event)}
      >
        <ReminderDialogTarget
          dialog={dialog}
          values={values}
          errors={errors}
          lookup={lookup}
          cropGroups={cropGroups}
          today={today}
          handlers={handlers}
        />
        <ReminderTaskFields
          values={values}
          errors={errors}
          typeLockText={view?.isTypeLocked ? typeLockText(view) : undefined}
          onTypeChange={(type) => change({ ...values, type }, ['type'])}
          onDayChange={(scheduledDate) =>
            change({ ...values, scheduledDate }, ['scheduledDate'])
          }
          onNotesChange={(notes) => change({ ...values, notes }, ['notes'])}
        />
      </form>
    </Modal>
  );
}
