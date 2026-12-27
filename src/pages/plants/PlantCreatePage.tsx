import { useState, type SubmitEvent } from 'react';
import { useReportedNavigate } from '../../shared/observability/useReportedNavigate';

import { t } from '../../i18n/core/t';
import Button from '../../shared/components/Button/Button';
import { CancelConfirmModal } from '../../shared/components/Modal/CancelConfirmModal';
import { plantPath } from '../../shared/seo/recordPaths';
import { useToast } from '../../shared/toast/useToast';
import { usePlantFormState } from './components/PlantForm/hooks/usePlantFormState';
import { usePlantFormValidationContext } from './components/PlantForm/hooks/usePlantFormValidationContext';
import { PlantAnomaliesSection } from './components/PlantForm/PlantAnomaliesSection';
import { PlantIdentitySection } from './components/PlantForm/PlantIdentitySection';
import { PlantKnowledgeSection } from './components/PlantForm/PlantKnowledgeSection';
import { PlantNotesSection } from './components/PlantForm/PlantNotesSection';
import { PlantPhenologySection } from './components/PlantForm/PlantPhenologySection';
import { PlantResourcesSection } from './components/PlantForm/PlantResourcesSection';
import { PlantTraitsSection } from './components/PlantForm/PlantTraitsSection';
import {
  focusFirstPlantError,
  handlePlantSubmitError
} from './components/PlantForm/utils/normalizePlantApiErrors';
import { formStateToCreatePlantRequest } from './components/PlantForm/utils/plantFormRequestMappers';
import { initialPlantFormState } from './components/PlantForm/utils/plantFormStateMappers';
import { NO_ANOMALIES } from './components/PlantForm/utils/plantFormAnomalyMapper';
import { useCreatePlant } from './hooks/useCreatePlant';

import './plantCreatePage.css';
import './components/PlantForm/plantForm.css';

export default function PlantCreatePage() {
  const navigate = useReportedNavigate('plant-create');
  const createMutation = useCreatePlant();
  const { dismissAll, showErrorToast } = useToast();
  const [validationSummary, setValidationSummary] = useState<string | null>(
    null
  );
  const [isCancelModalOpen, setIsCancelModalOpen] = useState<boolean>(false);

  const { values, errors, isDirty, setField, validate, setErrors } =
    usePlantFormState(initialPlantFormState());

  const originalAnomalies = NO_ANOMALIES;

  const validationContext = usePlantFormValidationContext(originalAnomalies);

  const handleCancel = () => {
    if (isDirty) {
      setIsCancelModalOpen(true);
      return;
    }
    navigate('/plants');
  };

  const handleConfirmCancel = () => {
    setIsCancelModalOpen(false);
    navigate('/plants');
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
    try {
      const request = formStateToCreatePlantRequest(values);
      const result = await createMutation.mutateAsync(request);
      navigate(plantPath(result.plant));
    } catch (err: unknown) {
      handlePlantSubmitError(err, { setErrors, showErrorToast });
    }
  };

  return (
    <div className="plant-create-page">
      <header className="plant-create-page__header">
        <h1 className="plant-create-page__title">
          {t('plant.form.title_create')}
        </h1>
        <p className="plant-create-page__subtitle">
          {t('plant.form.subtitle_create')}
        </p>
      </header>

      <form className="plant-form" onSubmit={handleSubmit}>
        <PlantIdentitySection
          values={values}
          errors={errors}
          onChange={setField}
        />
        <PlantTraitsSection
          values={values}
          errors={errors}
          onChange={setField}
        />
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
        <PlantNotesSection
          values={values}
          errors={errors}
          onChange={setField}
        />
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
            variant="secondary"
            onClick={handleCancel}
            disabled={createMutation.isPending}
          >
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? t('common.creating') : t('common.save')}
          </Button>
        </div>
      </form>

      <CancelConfirmModal
        isOpen={isCancelModalOpen}
        prompt={t('plant.form.cancel_confirm')}
        onConfirm={handleConfirmCancel}
        onCancel={() => setIsCancelModalOpen(false)}
      />
    </div>
  );
}
