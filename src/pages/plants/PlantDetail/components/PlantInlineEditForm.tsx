import { useState, type SubmitEvent } from 'react';
import { useReportedNavigate } from '../../../../shared/observability/useReportedNavigate';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { CancelConfirmModal } from '../../../../shared/components/Modal/CancelConfirmModal';
import { PreconditionFailedError } from '../../../../shared/errors/PreconditionFailedError';
import { useToast } from '../../../../shared/toast/useToast';
import type { Plant } from '../../../../types/Plants/Plant';
import { PlantDeleteConfirmModal } from '../../components/PlantDeleteConfirmModal/PlantDeleteConfirmModal';
import { usePlantFormState } from '../../components/PlantForm/hooks/usePlantFormState';
import { usePlantFormValidationContext } from '../../components/PlantForm/hooks/usePlantFormValidationContext';
import { PlantAnomaliesSection } from '../../components/PlantForm/PlantAnomaliesSection';
import { PlantIdentitySection } from '../../components/PlantForm/PlantIdentitySection';
import { PlantKnowledgeSection } from '../../components/PlantForm/PlantKnowledgeSection';
import { PlantNotesSection } from '../../components/PlantForm/PlantNotesSection';
import { PlantPhenologySection } from '../../components/PlantForm/PlantPhenologySection';
import { PlantResourcesSection } from '../../components/PlantForm/PlantResourcesSection';
import { PlantTraitsSection } from '../../components/PlantForm/PlantTraitsSection';
import { canonicalPlantToFormState } from '../../components/PlantForm/utils/plantFormStateMappers';
import {
  focusFirstPlantError,
  handlePlantSubmitError
} from '../../components/PlantForm/utils/normalizePlantApiErrors';
import { formStateToUpdatePlantRequest } from '../../components/PlantForm/utils/plantFormRequestMappers';
import { NO_ANOMALIES } from '../../components/PlantForm/utils/plantFormAnomalyMapper';
import { useDeletePlant } from '../../hooks/useDeletePlant';
import { useUpdatePlant } from '../../hooks/useUpdatePlant';

import '../../components/PlantForm/plantForm.css';

interface Props {
  readonly plant: Plant;
  readonly etag: string;
  readonly onCancel: () => void;
  readonly onSuccess: (updated: Plant, newEtag: string) => void;
  readonly onReload: () => void;
}

export function PlantInlineEditForm({
  plant,
  etag,
  onCancel,
  onSuccess,
  onReload
}: Props) {
  const navigate = useReportedNavigate('plant-inline-edit');
  const { values, errors, isDirty, setField, validate, setErrors } =
    usePlantFormState(canonicalPlantToFormState(plant));
  const originalAnomalies = plant.anomalies ?? NO_ANOMALIES;
  const validationContext = usePlantFormValidationContext(originalAnomalies);
  const { dismissAll, showErrorToast } = useToast();

  const [hasConflict, setHasConflict] = useState<boolean>(false);
  const [validationSummary, setValidationSummary] = useState<string | null>(
    null
  );
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState<boolean>(false);
  const updateMutation = useUpdatePlant();
  const deleteMutation = useDeletePlant();

  const handleCancel = () => {
    if (isDirty) {
      setIsCancelModalOpen(true);
      return;
    }
    onCancel();
  };

  const handleConfirmCancel = () => {
    setIsCancelModalOpen(false);
    onCancel();
  };

  const handleConfirmDelete = async () => {
    try {
      await deleteMutation.mutateAsync({ id: plant.id, etag });
      setIsDeleteModalOpen(false);
      navigate('/plants');
    } catch (err: unknown) {
      setIsDeleteModalOpen(false);
      if (err instanceof PreconditionFailedError) {
        setHasConflict(true);
      }
      showErrorToast(err);
    }
  };

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    dismissAll();

    if (!validate(validationContext)) {
      setValidationSummary(t('plant.form.validation.summary'));
      focusFirstPlantError();
      return;
    }

    setValidationSummary(null);
    setHasConflict(false);
    try {
      const patch = formStateToUpdatePlantRequest(values, plant);
      const result = await updateMutation.mutateAsync({
        id: plant.id,
        patch,
        etag
      });
      onSuccess(result.plant, result.etag);
    } catch (err: unknown) {
      if (err instanceof PreconditionFailedError) {
        setHasConflict(true);
        showErrorToast(err);
      } else {
        handlePlantSubmitError(err, { setErrors, showErrorToast });
      }
    }
  };

  return (
    <form className="plant-form" onSubmit={handleSubmit}>
      {hasConflict && (
        <div role="alert" className="plant-form__conflict-banner">
          <strong>{t('plant.form.conflict.title')}</strong>
          <p>{t('plant.form.conflict.message')}</p>
          <Button variant="primary" onClick={onReload}>
            {t('plant.form.conflict.reload_button')}
          </Button>
        </div>
      )}

      <PlantIdentitySection
        values={values}
        errors={errors}
        onChange={setField}
      />
      <PlantTraitsSection values={values} errors={errors} onChange={setField} />
      <PlantPhenologySection
        values={values}
        errors={errors}
        onChange={setField}
      />
      <PlantKnowledgeSection
        values={values}
        errors={errors}
        onChange={setField}
      />
      <PlantAnomaliesSection
        values={values}
        errors={errors}
        onChange={setField}
        originalAnomalies={originalAnomalies}
      />
      <PlantNotesSection values={values} errors={errors} onChange={setField} />
      <PlantResourcesSection
        values={values}
        errors={errors}
        onChange={setField}
      />

      {validationSummary && (
        <div role="alert" className="plant-form__validation-summary">
          {validationSummary}
        </div>
      )}

      <div className="plant-form__actions">
        <Button
          variant="danger"
          onClick={() => setIsDeleteModalOpen(true)}
          disabled={updateMutation.isPending || deleteMutation.isPending}
        >
          {deleteMutation.isPending ? t('common.deleting') : t('common.delete')}
        </Button>
        <Button
          variant="secondary"
          onClick={handleCancel}
          disabled={updateMutation.isPending || deleteMutation.isPending}
        >
          {t('common.cancel')}
        </Button>
        <Button
          variant="primary"
          type="submit"
          disabled={updateMutation.isPending || deleteMutation.isPending}
        >
          {updateMutation.isPending
            ? t('common.saving')
            : t('common.save_changes')}
        </Button>
      </div>

      <PlantDeleteConfirmModal
        isOpen={isDeleteModalOpen}
        plantName={plant.identity.name.primary}
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteModalOpen(false)}
        isDeleting={deleteMutation.isPending}
      />

      <CancelConfirmModal
        isOpen={isCancelModalOpen}
        prompt={t('plant.form.cancel_confirm')}
        onConfirm={handleConfirmCancel}
        onCancel={() => setIsCancelModalOpen(false)}
      />
    </form>
  );
}
