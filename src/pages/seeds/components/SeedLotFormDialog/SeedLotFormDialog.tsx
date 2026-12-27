import {
  useCallback,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type SubmitEvent
} from 'react';

import '../../../../i18n/messages/seeds';
import { t } from '../../../../i18n/core/t';
import PlantRelationSearchCombobox from '../../../../components/plants/PlantRelationSearchCombobox/PlantRelationSearchCombobox';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';
import Select from '../../../../shared/components/Select/Select';
import { showErrorToast } from '../../../../shared/toast/showErrorToast';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import type {
  CreateSeedLot,
  SeedLot,
  UpdateSeedLot
} from '../../../../types/SeedLot/SeedLot';
import {
  buildSeedLotMutationPayload,
  initialSeedLotFormValues,
  validateSeedLotForm,
  type SeedLotFormErrors,
  type SeedLotFormValues
} from '../../utils/seedLotForm';
import { classifySeedLotWriteError } from '../../utils/seedLotWriteErrors';
import { fieldLabel, resolveErrorText } from './seedLotFormDialogTexts';
import './seedLotFormDialog.css';

export interface SeedLotFormDialogProps {
  readonly isOpen: boolean;
  readonly lot?: SeedLot;
  readonly initialPlantName?: string;
  readonly onClose: () => void;
  readonly onSubmit: (payload: CreateSeedLot | UpdateSeedLot) => Promise<void>;
}

export default function SeedLotFormDialog({
  isOpen,
  lot,
  initialPlantName,
  onClose,
  onSubmit
}: SeedLotFormDialogProps) {
  const isEdit = Boolean(lot);
  const [values, setValues] = useState<SeedLotFormValues>(() =>
    initialSeedLotFormValues(lot)
  );
  const [selectedPlant, setSelectedPlant] = useState<PlantListItem | null>(
    null
  );
  const [errors, setErrors] = useState<SeedLotFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const formId = useId();
  const plantId = useId();
  const originId = useId();
  const varietyId = useId();
  const supplierId = useId();
  const seasonId = useId();
  const purchasedAtId = useId();
  const harvestedAtId = useId();
  const expiresAtId = useId();
  const notesId = useId();

  const handleChange = useCallback(
    (
      e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
    ) => {
      const { name, value } = e.target;
      setValues((prev) => ({ ...prev, [name]: value }));
      setErrors((prev) =>
        prev[name as keyof SeedLotFormErrors]
          ? { ...prev, [name]: undefined }
          : prev
      );
    },
    []
  );

  const focusFirstError = useCallback((fieldErrors: SeedLotFormErrors) => {
    const firstField = Object.keys(fieldErrors)[0];
    if (!firstField || !formRef.current) return;
    const element = formRef.current.querySelector<HTMLElement>(
      `[name="${firstField}"]`
    );
    element?.focus();
  }, []);

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const clientErrors = validateSeedLotForm(values, isEdit);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      focusFirstError(clientErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const payload = buildSeedLotMutationPayload(values, lot);
      await onSubmit(payload);
      onClose();
    } catch (error) {
      const failure = classifySeedLotWriteError(error);
      if (failure.kind === 'fieldErrors') {
        setErrors(failure.errors);
        focusFirstError(failure.errors);
        const namedFields = Object.keys(failure.errors)
          .map(fieldLabel)
          .join(', ');
        showErrorToast(
          undefined,
          t('seeds.errors.server_fields', { fields: namedFields })
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const originOptions = [
    { value: 'purchased', label: t('seeds.origin.purchased') },
    { value: 'own', label: t('seeds.origin.own') },
    { value: 'exchange', label: t('seeds.origin.exchange') }
  ];

  const title = isEdit
    ? t('seeds.form.edit_title')
    : t('seeds.form.create_title');

  const plantDisplayName = initialPlantName ?? lot?.plantId ?? '';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      maxWidth="560px"
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={isSubmitting}>
            {t('seeds.form.cancel')}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={isSubmitting}
          >
            {isEdit
              ? t('seeds.form.submit_edit')
              : t('seeds.form.submit_create')}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className="seed-lot-form"
      >
        <div className="seed-lot-form__field">
          <label
            htmlFor={isEdit ? undefined : plantId}
            className="seed-lot-form__label"
          >
            {t('seeds.form.plant')}
          </label>
          {isEdit ? (
            <div className="seed-lot-form__readonly-plant">
              {plantDisplayName}
            </div>
          ) : (
            <PlantRelationSearchCombobox
              selectedPlant={selectedPlant}
              onSelectPlant={(plant) => {
                setSelectedPlant(plant);
                setValues((prev) => ({ ...prev, plantId: plant?.id ?? '' }));
                setErrors((prev) => ({ ...prev, plantId: undefined }));
              }}
            />
          )}
          {errors.plantId && (
            <span className="seed-lot-form__error" role="alert">
              {resolveErrorText(errors.plantId)}
            </span>
          )}
        </div>

        <div className="seed-lot-form__field">
          <label htmlFor={originId} className="seed-lot-form__label">
            {t('seeds.origin.label')}
          </label>
          <Select
            id={originId}
            name="origin"
            value={values.origin}
            onChange={handleChange}
            options={originOptions}
            isInvalid={Boolean(errors.origin)}
          />
          {errors.origin && (
            <span className="seed-lot-form__error" role="alert">
              {resolveErrorText(errors.origin)}
            </span>
          )}
        </div>

        <div className="seed-lot-form__field">
          <label htmlFor={varietyId} className="seed-lot-form__label">
            {t('seeds.form.variety')}
          </label>
          <input
            id={varietyId}
            name="variety"
            type="text"
            className="seed-lot-form__input"
            value={values.variety}
            onChange={handleChange}
            placeholder={t('seeds.form.variety_placeholder')}
            aria-invalid={Boolean(errors.variety)}
          />
          {errors.variety && (
            <span className="seed-lot-form__error" role="alert">
              {resolveErrorText(errors.variety)}
            </span>
          )}
        </div>

        <div className="seed-lot-form__row">
          <div className="seed-lot-form__field">
            <label htmlFor={supplierId} className="seed-lot-form__label">
              {t('seeds.form.supplier')}
            </label>
            <input
              id={supplierId}
              name="supplier"
              type="text"
              className="seed-lot-form__input"
              value={values.supplier}
              onChange={handleChange}
              placeholder={t('seeds.form.supplier_placeholder')}
              aria-invalid={Boolean(errors.supplier)}
            />
            {errors.supplier && (
              <span className="seed-lot-form__error" role="alert">
                {resolveErrorText(errors.supplier)}
              </span>
            )}
          </div>

          <div className="seed-lot-form__field">
            <label htmlFor={seasonId} className="seed-lot-form__label">
              {t('seeds.form.season')}
            </label>
            <input
              id={seasonId}
              name="season"
              type="text"
              className="seed-lot-form__input"
              value={values.season}
              onChange={handleChange}
              placeholder={t('seeds.form.season_placeholder')}
              aria-invalid={Boolean(errors.season)}
            />
            {errors.season && (
              <span className="seed-lot-form__error" role="alert">
                {resolveErrorText(errors.season)}
              </span>
            )}
          </div>
        </div>

        <div className="seed-lot-form__row">
          <div className="seed-lot-form__field">
            <label htmlFor={purchasedAtId} className="seed-lot-form__label">
              {t('seeds.form.purchasedAt')}
            </label>
            <input
              id={purchasedAtId}
              name="purchasedAt"
              type="date"
              className="seed-lot-form__input"
              value={values.purchasedAt}
              onChange={handleChange}
              aria-invalid={Boolean(errors.purchasedAt)}
            />
            {errors.purchasedAt && (
              <span className="seed-lot-form__error" role="alert">
                {resolveErrorText(errors.purchasedAt)}
              </span>
            )}
          </div>

          <div className="seed-lot-form__field">
            <label htmlFor={harvestedAtId} className="seed-lot-form__label">
              {t('seeds.form.harvestedAt')}
            </label>
            <input
              id={harvestedAtId}
              name="harvestedAt"
              type="date"
              className="seed-lot-form__input"
              value={values.harvestedAt}
              onChange={handleChange}
              aria-invalid={Boolean(errors.harvestedAt)}
            />
            {errors.harvestedAt && (
              <span className="seed-lot-form__error" role="alert">
                {resolveErrorText(errors.harvestedAt)}
              </span>
            )}
          </div>

          <div className="seed-lot-form__field">
            <label htmlFor={expiresAtId} className="seed-lot-form__label">
              {t('seeds.form.expiresAt')}
            </label>
            <input
              id={expiresAtId}
              name="expiresAt"
              type="date"
              className="seed-lot-form__input"
              value={values.expiresAt}
              onChange={handleChange}
              aria-invalid={Boolean(errors.expiresAt)}
            />
            {errors.expiresAt && (
              <span className="seed-lot-form__error" role="alert">
                {resolveErrorText(errors.expiresAt)}
              </span>
            )}
          </div>
        </div>

        <div className="seed-lot-form__field">
          <label htmlFor={notesId} className="seed-lot-form__label">
            {t('seeds.form.notes')}
          </label>
          <textarea
            id={notesId}
            name="notes"
            rows={3}
            className="seed-lot-form__textarea"
            value={values.notes}
            onChange={handleChange}
            placeholder={t('seeds.form.notes_placeholder')}
            aria-invalid={Boolean(errors.notes)}
          />
          {errors.notes && (
            <span className="seed-lot-form__error" role="alert">
              {resolveErrorText(errors.notes)}
            </span>
          )}
        </div>
      </form>
    </Modal>
  );
}
