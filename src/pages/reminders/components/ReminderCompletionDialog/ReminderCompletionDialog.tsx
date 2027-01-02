import { useCallback, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/reminderCompletion';
import FormDialog from '../../../../shared/components/FormDialog/FormDialog';
import Notice from '../../../../shared/components/Notice/Notice';
import TextArea from '../../../../shared/components/TextArea/TextArea';
import TextField from '../../../../shared/components/TextField/TextField';
import type { AnomalySummary } from '../../../../types/Anomaly/Anomaly';
import { LOG_TREATMENT_TARGETS } from '../../../../types/CultivationLog/cultivationLogValues';
import { REMINDER_TYPES } from '../../../../types/Reminder/Reminder';
import type { CompleteReminderRequest } from '../../../../types/Reminder/ReminderCompletion';
import LogDetailFields from '../../../cultivationLog/components/LogFormDialog/LogDetailFields';
import { useLogCatalogs } from '../../../cultivationLog/hooks/useLogCatalogs';
import { withoutErrorsOf } from '../../../cultivationLog/hooks/useLogForm';
import { fitsTarget } from '../../../cultivationLog/utils/anomalyTargetFit';
import {
  changeLogForm,
  type LogFormValues
} from '../../../cultivationLog/utils/logForm';
import { logFormErrorTexts } from '../../../cultivationLog/utils/logFormTexts';
import type { CompletionFormTarget } from '../../hooks/useReminderCompletion';
import {
  useHarvestSpecies,
  type CompletionGarden
} from '../../hooks/useHarvestSpecies';
import {
  completionErrors,
  completionRequest,
  completionValues,
  hasCompletionErrors,
  NO_COMPLETION_ERRORS,
  type CompletionFormErrors,
  type HarvestRow,
  type HarvestRows
} from '../../utils/completionForm';
import { recordedHarvest, recordedValues } from '../../utils/recordedWork';
import { pestLabel, reminderTypeKey } from '../../utils/reminderTexts';
import HarvestSection from './HarvestSection';

export interface ReminderCompletionDialogProps {
  readonly target: CompletionFormTarget;
  readonly garden: CompletionGarden;
  readonly anomaly?: AnomalySummary;
  readonly today: string;
  readonly isSending: boolean;
  readonly onSubmit: (request: CompleteReminderRequest) => void;
  readonly onClose: () => void;
}

function bringIntoView(element: HTMLElement | null) {
  element?.scrollIntoView?.({ block: 'nearest' });
}

function fittingTargets(anomaly: AnomalySummary | undefined) {
  const fitting = LOG_TREATMENT_TARGETS.filter((target) =>
    fitsTarget(anomaly?.category, target)
  );
  return fitting.length > 0 ? fitting : LOG_TREATMENT_TARGETS;
}

export default function ReminderCompletionDialog({
  target,
  garden,
  anomaly,
  today,
  isSending,
  onSubmit,
  onClose
}: ReminderCompletionDialogProps) {
  const { view, type, recorded, refused, failure } = target;
  const { anomalySlug } = view;
  const catalogs = useLogCatalogs({
    gardenInputs:
      type === REMINDER_TYPES.fertilization ||
      type === REMINDER_TYPES.treatment,
    anomalies: type === REMINDER_TYPES.treatment && !anomalySlug
  });
  const anomaliesBySlug = catalogs.anomalies.bySlug;
  const [values, setValues] = useState<LogFormValues>(() => ({
    ...(recorded ? recordedValues(recorded, today) : completionValues(today)),
    type
  }));
  const [rows, setRows] = useState<HarvestRows>(() =>
    recordedHarvest(recorded ?? [], garden.cropsById)
  );
  const [recordedIds] = useState(() => Object.keys(rows));
  const [errors, setErrors] = useState<CompletionFormErrors>(
    refused ?? NO_COMPLETION_ERRORS
  );
  const [shownRefusal, setShownRefusal] = useState(refused);
  const [focusRequest, setFocusRequest] = useState(refused ? 1 : 0);

  if (refused !== shownRefusal) {
    setShownRefusal(refused);
    if (refused) {
      setErrors(refused);
      setFocusRequest((count) => count + 1);
    }
  }

  const treatmentTargets =
    type === REMINDER_TYPES.treatment && anomalySlug
      ? fittingTargets(anomaly)
      : undefined;
  const sentValues: LogFormValues = treatmentTargets
    ? {
        ...values,
        anomalySlug: '',
        target:
          treatmentTargets.length === 1 ? treatmentTargets[0] : values.target
      }
    : values;
  const harvest = useHarvestSpecies({
    view,
    garden,
    date: values.date,
    today,
    recordedIds
  });
  const { species } = harvest;

  const change = useCallback(
    (patch: Partial<LogFormValues>) => {
      setValues((current) =>
        changeLogForm(
          current,
          patch,
          (slug) => anomaliesBySlug.get(slug)?.category
        )
      );
      setErrors((current) => ({
        ...current,
        work: withoutErrorsOf(current.work, patch)
      }));
    },
    [anomaliesBySlug]
  );

  function changeRow(plantId: string, row: HarvestRow) {
    setRows((current) => ({ ...current, [plantId]: row }));
    setErrors((current) => {
      const speciesErrors = { ...current.species };
      delete speciesErrors[plantId];
      return { ...current, species: speciesErrors, noSpecies: false };
    });
  }

  function submit() {
    const input = { type, values: sentValues, rows, species };
    const found = completionErrors(input, today);
    setErrors(found);
    if (hasCompletionErrors(found)) {
      setFocusRequest((count) => count + 1);
      return;
    }
    onSubmit(completionRequest(input));
  }

  const texts = logFormErrorTexts(errors.work, today);
  const isHarvest = type === REMINDER_TYPES.harvest;

  return (
    <FormDialog
      title={t(
        recorded
          ? 'reminderCompletion.form.correctTitle'
          : 'reminderCompletion.form.title',
        {
          type: t(reminderTypeKey(type)).toLocaleLowerCase('es')
        }
      )}
      submitText={t(
        recorded
          ? 'reminderCompletion.form.correctSubmit'
          : 'reminderCompletion.form.submit'
      )}
      cancelText={t('cultivationLog.form.cancel')}
      isSaving={isSending}
      isSubmitDisabled={
        isHarvest && (species.length === 0 || harvest.isLoading)
      }
      errorFocusRequest={focusRequest}
      onSubmit={submit}
      onClose={onClose}
    >
      {anomalySlug && (
        <p>
          {t('reminderCompletion.form.against', {
            name: pestLabel(anomalySlug, anomaly?.name)
          })}
        </p>
      )}
      <TextField
        density="compact"
        type="date"
        label={t('cultivationLog.form.day')}
        max={today}
        value={values.date}
        error={texts.date}
        onChange={(date) => change({ date })}
      />
      {isHarvest && (
        <HarvestSection
          harvest={harvest}
          rows={rows}
          errors={errors}
          today={today}
          onChange={changeRow}
        />
      )}
      {!isHarvest && (
        <LogDetailFields
          values={sentValues}
          errors={texts}
          catalogs={catalogs}
          treatmentTargets={treatmentTargets}
          onChange={change}
        />
      )}
      <TextArea
        density="compact"
        label={t('cultivationLog.form.notes')}
        value={values.notes}
        error={texts.notes}
        onChange={(notes) => change({ notes })}
      />
      {failure && !isSending && (
        <div ref={bringIntoView}>
          <Notice isAlert tone="warning" density="compact" text={failure} />
        </div>
      )}
    </FormDialog>
  );
}
