import { useState, type SubmitEvent } from 'react';

import { t } from '../../../i18n/core/t';
import { tValue } from '../../../i18n/core/tValue';
import Button from '../../../shared/components/Button/Button';
import Icon from '../../../shared/components/Icon/Icon';
import {
  GARDEN_INPUT_ACTIONS,
  GARDEN_INPUT_CATEGORIES,
  type GardenInputAction,
  type GardenInputCategory
} from '../../../types/GardenInput/GardenInput';
import {
  validateGardenInputForm,
  type GardenInputFormErrors,
  type GardenInputFormValues
} from '../utils/gardenInputValidation';
import type {
  ArticleResourceFormItem,
  ImageResourceFormItem,
  VideoResourceFormItem
} from '../../../shared/types/ResourceFormItem';
import RecipeFormSection from './RecipeFormSection';
import ResourcesFormSection from './ResourcesFormSection';

import './gardenInputForm.css';

export interface GardenInputFormProps {
  readonly initialValues?: Partial<GardenInputFormValues>;
  readonly isCreate: boolean;
  readonly isSubmitting: boolean;
  readonly onSubmit: (values: GardenInputFormValues) => Promise<void>;
  readonly onCancel: () => void;
  readonly onDirtyChange?: (isDirty: boolean) => void;
  readonly externalError?: string;
}

const defaultValues: GardenInputFormValues = {
  slug: '',
  name: '',
  category: 'defense',
  description: '',
  actions: [],
  activeIngredientsText: '',
  nutrientsText: '',
  targetsText: '',
  recipes: [],
  images: [],
  videoResources: [],
  articleResources: []
};

function resolveSubmitButtonLabel(
  isSubmitting: boolean | undefined,
  isCreate: boolean | undefined
): string {
  if (isSubmitting) {
    return t('gardenInput.form.submitting');
  }
  if (isCreate) {
    return t('gardenInput.form.submit_create');
  }
  return t('gardenInput.form.submit_edit');
}

export default function GardenInputForm({
  initialValues,
  isCreate,
  isSubmitting,
  onSubmit,
  onCancel,
  onDirtyChange,
  externalError
}: GardenInputFormProps) {
  const [values, setValues] = useState<GardenInputFormValues>({
    ...defaultValues,
    ...initialValues
  });
  const [errors, setErrors] = useState<GardenInputFormErrors>({});

  const isDirty =
    JSON.stringify(values) !==
    JSON.stringify({ ...defaultValues, ...initialValues });

  if (onDirtyChange) {
    onDirtyChange(isDirty);
  }

  function handleActionToggle(action: GardenInputAction) {
    const current = values.actions;
    const exists = current.includes(action);
    const updated = exists
      ? current.filter((a) => a !== action)
      : [...current, action];
    setValues((prev) => ({ ...prev, actions: updated }));
  }

  function addImage() {
    setValues((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        { id: crypto.randomUUID(), url: '', title: '', source: '' }
      ]
    }));
  }

  function updateImage(
    id: string,
    patch: Partial<Omit<ImageResourceFormItem, 'id'>>
  ) {
    setValues((prev) => ({
      ...prev,
      images: prev.images.map((img) =>
        img.id === id ? { ...img, ...patch } : img
      )
    }));
  }

  function removeImage(id: string) {
    setValues((prev) => ({
      ...prev,
      images: prev.images.filter((img) => img.id !== id)
    }));
  }

  function addVideo() {
    setValues((prev) => ({
      ...prev,
      videoResources: [
        ...prev.videoResources,
        { id: crypto.randomUUID(), url: '', title: '' }
      ]
    }));
  }

  function updateVideo(
    id: string,
    patch: Partial<Omit<VideoResourceFormItem, 'id'>>
  ) {
    setValues((prev) => ({
      ...prev,
      videoResources: prev.videoResources.map((v) =>
        v.id === id ? { ...v, ...patch } : v
      )
    }));
  }

  function removeVideo(id: string) {
    setValues((prev) => ({
      ...prev,
      videoResources: prev.videoResources.filter((v) => v.id !== id)
    }));
  }

  function addArticle() {
    setValues((prev) => ({
      ...prev,
      articleResources: [
        ...prev.articleResources,
        { id: crypto.randomUUID(), url: '', title: '' }
      ]
    }));
  }

  function updateArticle(
    id: string,
    patch: Partial<Omit<ArticleResourceFormItem, 'id'>>
  ) {
    setValues((prev) => ({
      ...prev,
      articleResources: prev.articleResources.map((a) =>
        a.id === id ? { ...a, ...patch } : a
      )
    }));
  }

  function removeArticle(id: string) {
    setValues((prev) => ({
      ...prev,
      articleResources: prev.articleResources.filter((a) => a.id !== id)
    }));
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    const validationErrors = validateGardenInputForm(values, { isCreate });
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    await onSubmit(values);
  }

  return (
    <form className="garden-input-form" onSubmit={handleSubmit} noValidate>
      {externalError && (
        <div className="garden-input-form__alert" role="alert">
          <Icon name="warning" decorative />
          <span>{externalError}</span>
        </div>
      )}

      <div className="garden-input-form__group">
        <label htmlFor="garden-input-name" className="garden-input-form__label">
          {t('gardenInput.form.name')} *
        </label>
        <input
          id="garden-input-name"
          type="text"
          className="garden-input-form__input"
          value={values.name}
          placeholder={t('gardenInput.form.name_placeholder')}
          onChange={(e) =>
            setValues((prev) => ({ ...prev, name: e.target.value }))
          }
        />
        {errors.name && (
          <span className="garden-input-form__error" role="alert">
            {errors.name}
          </span>
        )}
      </div>

      <div className="garden-input-form__group">
        <label htmlFor="garden-input-slug" className="garden-input-form__label">
          {t('gardenInput.form.slug')} *
        </label>
        <input
          id="garden-input-slug"
          type="text"
          className="garden-input-form__input"
          value={values.slug}
          disabled={!isCreate}
          placeholder={t('gardenInput.form.slug_placeholder')}
          onChange={(e) =>
            setValues((prev) => ({ ...prev, slug: e.target.value }))
          }
        />
        <span className="garden-input-form__hint">
          {isCreate
            ? t('gardenInput.form.slug_hint')
            : t('gardenInput.form.slug_locked_hint')}
        </span>
        {errors.slug && (
          <span className="garden-input-form__error" role="alert">
            {errors.slug}
          </span>
        )}
      </div>

      <div className="garden-input-form__group">
        <label
          htmlFor="garden-input-category"
          className="garden-input-form__label"
        >
          {t('gardenInput.form.category')} *
        </label>
        <select
          id="garden-input-category"
          className="garden-input-form__select"
          value={values.category}
          onChange={(e) =>
            setValues((prev) => ({
              ...prev,
              category: e.target.value as GardenInputCategory
            }))
          }
        >
          {GARDEN_INPUT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {tValue('gardenInput.categoryValues', cat)}
            </option>
          ))}
        </select>
        {errors.category && (
          <span className="garden-input-form__error" role="alert">
            {errors.category}
          </span>
        )}
      </div>

      <fieldset className="garden-input-form__group">
        <legend className="garden-input-form__label">
          {t('gardenInput.form.actions')}
        </legend>
        <div className="garden-input-form__chips">
          {GARDEN_INPUT_ACTIONS.map((act) => {
            const isSelected = values.actions.includes(act);
            return (
              <button
                key={act}
                type="button"
                className={`garden-input-form-chip ${
                  isSelected ? 'garden-input-form-chip--active' : ''
                }`}
                aria-pressed={isSelected}
                onClick={() => handleActionToggle(act)}
              >
                {tValue('gardenInput.actionValues', act)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="garden-input-form__group">
        <label
          htmlFor="garden-input-description"
          className="garden-input-form__label"
        >
          {t('gardenInput.form.description')}
        </label>
        <textarea
          id="garden-input-description"
          className="garden-input-form__textarea"
          value={values.description ?? ''}
          placeholder={t('gardenInput.form.description_placeholder')}
          onChange={(e) =>
            setValues((prev) => ({ ...prev, description: e.target.value }))
          }
        />
        {errors.description && (
          <span className="garden-input-form__error" role="alert">
            {errors.description}
          </span>
        )}
      </div>

      <div className="garden-input-form__group">
        <label
          htmlFor="garden-input-activeIngredients"
          className="garden-input-form__label"
        >
          {t('gardenInput.form.active_ingredients')}
        </label>
        <input
          id="garden-input-activeIngredients"
          type="text"
          className="garden-input-form__input"
          value={values.activeIngredientsText ?? ''}
          placeholder={t('gardenInput.form.active_ingredients_placeholder')}
          onChange={(e) =>
            setValues((prev) => ({
              ...prev,
              activeIngredientsText: e.target.value
            }))
          }
        />
      </div>

      <div className="garden-input-form__group">
        <label
          htmlFor="garden-input-nutrients"
          className="garden-input-form__label"
        >
          {t('gardenInput.form.nutrients')}
        </label>
        <input
          id="garden-input-nutrients"
          type="text"
          className="garden-input-form__input"
          value={values.nutrientsText ?? ''}
          placeholder={t('gardenInput.form.nutrients_placeholder')}
          onChange={(e) =>
            setValues((prev) => ({
              ...prev,
              nutrientsText: e.target.value
            }))
          }
        />
      </div>

      <div className="garden-input-form__group">
        <label
          htmlFor="garden-input-targets"
          className="garden-input-form__label"
        >
          {t('gardenInput.form.targets')}
        </label>
        <input
          id="garden-input-targets"
          type="text"
          className="garden-input-form__input"
          value={values.targetsText ?? ''}
          placeholder={t('gardenInput.form.targets_placeholder')}
          onChange={(e) =>
            setValues((prev) => ({
              ...prev,
              targetsText: e.target.value
            }))
          }
        />
      </div>

      <ResourcesFormSection
        images={values.images}
        videoResources={values.videoResources}
        articleResources={values.articleResources}
        onAddImage={addImage}
        onUpdateImage={updateImage}
        onRemoveImage={removeImage}
        onAddVideo={addVideo}
        onUpdateVideo={updateVideo}
        onRemoveVideo={removeVideo}
        onAddArticle={addArticle}
        onUpdateArticle={updateArticle}
        onRemoveArticle={removeArticle}
        error={errors.resources}
      />

      <RecipeFormSection
        recipes={values.recipes}
        errors={errors}
        onChange={(recipes) => setValues((prev) => ({ ...prev, recipes }))}
      />

      <div className="garden-input-form__actions">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          {t('gardenInput.form.cancel')}
        </Button>
        <Button variant="primary" type="submit" disabled={isSubmitting}>
          {resolveSubmitButtonLabel(isSubmitting, isCreate)}
        </Button>
      </div>
    </form>
  );
}
