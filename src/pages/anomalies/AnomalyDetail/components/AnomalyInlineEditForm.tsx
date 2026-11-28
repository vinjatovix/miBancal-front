import { useMemo, useState, type SubmitEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { CancelConfirmModal } from '../../../../shared/components/Modal/CancelConfirmModal';
import { UnsavedChangesGuard } from '../../../../shared/components/UnsavedChangesGuard/UnsavedChangesGuard';
import { useToast } from '../../../../shared/toast/useToast';
import type { Anomaly } from '../../../../types/Anomaly/Anomaly';
import { AnomalyFormActions } from '../../components/AnomalyForm/AnomalyFormActions';
import { AnomalyFormFeedback } from '../../components/AnomalyForm/AnomalyFormFeedback';
import { AnomalyFormFields } from '../../components/AnomalyForm/AnomalyFormFields';
import { AnomalyRemediesSection } from '../../components/AnomalyForm/components/AnomalyRemediesSection';
import { useAnomalyFormState } from '../../components/AnomalyForm/hooks/useAnomalyFormState';
import { useAnomalyRemediesHandlers } from '../../components/AnomalyForm/hooks/useAnomalyRemediesHandlers';
import {
  anomalyToFormState,
  formStateToUpdateAnomalyRequest
} from '../../components/AnomalyForm/utils/anomalyFormMappers';
import { focusFirstFormError } from '../../components/AnomalyForm/utils/focusFirstFormError';
import { resolveAnomalySubmitError } from '../../components/AnomalyForm/utils/resolveAnomalySubmitError';
import { useActiveGardenInputs } from '../../hooks/useActiveGardenInputs';
import { useUpdateAnomaly } from '../../hooks/useUpdateAnomaly';

import '../../components/AnomalyForm/anomalyForm.css';

interface Props {
  readonly anomaly: Anomaly;
  readonly etag: string;
  readonly onCancel: () => void;
  readonly onSuccess: (anomaly: Anomaly) => void;
  readonly onReload: () => void;
}

export function AnomalyInlineEditForm({
  anomaly,
  etag,
  onCancel,
  onSuccess,
  onReload
}: Props) {
  const [initialState] = useState(() => anomalyToFormState(anomaly));
  const { values, errors, isDirty, setField, validate, setErrors } =
    useAnomalyFormState(initialState, 'edit');
  const { dismissAll, showErrorToast } = useToast();
  const [hasConflict, setHasConflict] = useState<boolean>(false);
  const [isSessionExpired, setIsSessionExpired] = useState<boolean>(false);
  const [validationSummary, setValidationSummary] = useState<string | null>(
    null
  );
  const [isCancelModalOpen, setIsCancelModalOpen] = useState<boolean>(false);
  const updateMutation = useUpdateAnomaly();
  const { options: activeInputs, isLoading: isActiveInputsLoading } =
    useActiveGardenInputs();
  const activeInputSlugs = useMemo(
    () =>
      isActiveInputsLoading
        ? undefined
        : new Set(activeInputs.map((input) => input.slug)),
    [activeInputs, isActiveInputsLoading]
  );
  const remediesHandlers = useAnomalyRemediesHandlers(
    values.remedies,
    setField
  );

  const handleCancel = () => {
    if (isDirty) {
      setIsCancelModalOpen(true);
      return;
    }
    onCancel();
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    dismissAll();

    if (!validate(activeInputSlugs)) {
      setValidationSummary(t('anomaly.form.validation.summary'));
      focusFirstFormError();
      return;
    }

    const patch = formStateToUpdateAnomalyRequest(values, initialState);
    if (Object.keys(patch).length === 0) {
      onCancel();
      return;
    }

    setValidationSummary(null);
    setHasConflict(false);
    setIsSessionExpired(false);
    try {
      const result = await updateMutation.mutateAsync({
        idOrSlug: anomaly.slug,
        patch,
        etag
      });
      onSuccess(result.anomaly);
    } catch (error: unknown) {
      const failure = resolveAnomalySubmitError(error);
      if (failure.kind === 'conflict') {
        setHasConflict(true);
        showErrorToast(error);
      } else if (failure.kind === 'session') {
        setIsSessionExpired(true);
      } else {
        setErrors(failure.fieldErrors);
        if (failure.message) {
          showErrorToast(failure.message);
        } else if (Object.keys(failure.fieldErrors).length > 0) {
          showErrorToast({
            title: t('admin.toast_error_title'),
            message: t('toast.form_validation_check')
          });
        } else {
          showErrorToast(error);
        }
      }
    }
  };

  return (
    <form className="anomaly-form" onSubmit={handleSubmit} noValidate>
      <UnsavedChangesGuard
        when={isDirty && !updateMutation.isSuccess}
        prompt={t('anomaly.form.cancel_confirm')}
      />
      {hasConflict && (
        <div role="alert" className="anomaly-form__conflict-banner">
          <strong>{t('anomaly.form.conflict.title')}</strong>
          <p>{t('anomaly.form.conflict.message')}</p>
          <Button variant="primary" onClick={onReload}>
            {t('anomaly.form.conflict.reload_button')}
          </Button>
        </div>
      )}
      <AnomalyFormFeedback
        validationSummary={validationSummary}
        isSessionExpired={isSessionExpired}
      />

      <fieldset className="anomaly-form__section">
        <legend className="anomaly-form__section-title">
          {t('anomaly.form.title_edit')}
        </legend>
        <AnomalyFormFields
          mode="edit"
          values={values}
          errors={errors}
          setField={setField}
        />
      </fieldset>

      <AnomalyRemediesSection
        remedies={values.remedies}
        activeInputs={activeInputs}
        activeInputSlugs={activeInputSlugs}
        error={errors.remedies}
        {...remediesHandlers}
      />

      <AnomalyFormActions
        isPending={updateMutation.isPending}
        submitLabel={
          updateMutation.isPending
            ? t('common.saving')
            : t('common.save_changes')
        }
        onCancel={handleCancel}
      />

      <CancelConfirmModal
        isOpen={isCancelModalOpen}
        prompt={t('anomaly.form.cancel_confirm')}
        onConfirm={() => {
          setIsCancelModalOpen(false);
          onCancel();
        }}
        onCancel={() => setIsCancelModalOpen(false)}
      />
    </form>
  );
}
