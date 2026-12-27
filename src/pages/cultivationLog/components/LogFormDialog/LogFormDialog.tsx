import { useCallback, useEffect, useId, useRef, type SubmitEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';
import type { CultivationLogEntry } from '../../../../types/CultivationLog/CultivationLogEntry';
import {
  RECORDABLE_LOG_TYPES,
  isRecordableLogType
} from '../../../../types/CultivationLog/cultivationLogValues';
import { useLogCatalogs } from '../../hooks/useLogCatalogs';
import type { LogGarden } from '../../hooks/useLogGarden';
import { useLogForm } from '../../hooks/useLogForm';
import { logTypeText } from '../../utils/cultivationLogTexts';
import { asksForSpecies } from '../../utils/logForm';
import LogChoiceField from './LogChoiceField';
import LogDetailFields from './LogDetailFields';
import LogFieldError from './LogFieldError';
import LogPlaceFields from './LogPlaceFields';
import LogSpeciesField from './LogSpeciesField';

import './logFormDialog.css';

export interface LogFormDialogProps {
  readonly garden: LogGarden;
  readonly today: string;
  readonly onClose: () => void;
  readonly onSaved: (entry: CultivationLogEntry) => void;
}

const BOTH_CATALOGS = { gardenInputs: true, anomalies: true } as const;

export default function LogFormDialog({
  garden,
  today,
  onClose,
  onSaved
}: LogFormDialogProps) {
  const formId = useId();
  const dateId = useId();
  const dateErrorId = useId();
  const notesId = useId();
  const notesErrorId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const catalogs = useLogCatalogs(BOTH_CATALOGS);
  const anomaliesBySlug = catalogs.anomalies.bySlug;
  const categoryOf = useCallback(
    (slug: string) => anomaliesBySlug.get(slug)?.category,
    [anomaliesBySlug]
  );
  const form = useLogForm({
    today,
    cropsById: garden.cropsById,
    categoryOf,
    onSaved
  });
  const { values, errors, isSaving, change } = form;

  useEffect(() => {
    if (form.focusRequest === 0) return;
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus();
  }, [form.focusRequest]);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void form.submit();
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      preventClose={isSaving}
      className="log-form-dialog"
      overlayClassName="log-form-dialog__overlay"
      title={t('cultivationLog.form.title')}
      footer={
        <div className="log-form__actions">
          <Button variant="neutral" onClick={onClose} disabled={isSaving}>
            {t('cultivationLog.form.cancel')}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={isSaving}
            aria-busy={isSaving || undefined}
          >
            {t('cultivationLog.form.save')}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        ref={formRef}
        className="log-form"
        noValidate
        onSubmit={submit}
      >
        <LogPlaceFields
          values={values}
          errors={errors}
          garden={garden}
          today={today}
          onChange={change}
        />
        <LogChoiceField
          field="type"
          label={t('cultivationLog.form.type')}
          value={values.type}
          placeholder={t('cultivationLog.picker.choose')}
          options={RECORDABLE_LOG_TYPES.map((type) => ({
            value: type,
            label: logTypeText(type)
          }))}
          error={errors.type}
          today={today}
          onChange={(type) =>
            change({ type: isRecordableLogType(type) ? type : '' })
          }
        />
        <div className="log-form__field">
          <label htmlFor={dateId} className="log-form__label">
            {t('cultivationLog.form.day')}
          </label>
          <input
            id={dateId}
            type="date"
            className="log-form__input"
            max={today}
            value={values.date}
            aria-invalid={errors.date ? 'true' : undefined}
            aria-describedby={errors.date ? dateErrorId : undefined}
            onChange={(event) => change({ date: event.target.value })}
          />
          <LogFieldError
            id={dateErrorId}
            field="date"
            error={errors.date}
            today={today}
          />
        </div>
        {asksForSpecies(values) && (
          <LogSpeciesField
            key={values.bedId}
            values={values}
            errors={errors}
            garden={garden}
            today={today}
            onChange={change}
          />
        )}
        <LogDetailFields
          values={values}
          errors={errors}
          catalogs={catalogs}
          today={today}
          onChange={change}
        />
        <div className="log-form__field">
          <label htmlFor={notesId} className="log-form__label">
            {t('cultivationLog.form.notes')}
          </label>
          <textarea
            id={notesId}
            className="log-form__input log-form__notes"
            rows={3}
            value={values.notes}
            aria-invalid={errors.notes ? 'true' : undefined}
            aria-describedby={errors.notes ? notesErrorId : undefined}
            onChange={(event) => change({ notes: event.target.value })}
          />
          <LogFieldError
            id={notesErrorId}
            field="notes"
            error={errors.notes}
            today={today}
          />
        </div>
      </form>
    </Modal>
  );
}
