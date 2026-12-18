import {
  useId,
  useRef,
  useState,
  type ReactElement,
  type SubmitEvent
} from 'react';

import BedEditField from '../../../../components/beds/BedEditDrawer/BedEditField';
import BedEnvironmentField from '../../../../components/beds/BedForm/BedEnvironmentField';
import BedShapeFields from '../../../../components/beds/BedForm/BedShapeFields';
import BedTypeChoiceField, {
  type BedTypeChoice
} from '../../../../components/beds/BedForm/BedTypeChoiceField';
import {
  GROWING_SPACE_PROFILES,
  type GrowingSpaceKind,
  type GrowingSpaceProfile
} from '../../../../components/beds/BedForm/growingSpaceProfiles';
import BedFormPanel from '../../../../components/beds/BedFormPanel/BedFormPanel';
import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { useToast } from '../../../../shared/toast/useToast';
import type { KnownBedShapeKind } from '../../../../types/Bed/BedShape';
import { useBedMutations } from '../../../beds/hooks/useBedMutations';
import {
  applyShapeKindChange,
  withoutShapeErrors
} from '../../../beds/utils/applyShapeKindChange';
import type { BedFormData } from '../../../beds/utils/bedFormShape';
import { buildCreateBedRequest } from '../../../beds/utils/buildCreateBedRequest';
import { mapBedError } from '../../../beds/utils/mapBedError';
import {
  validateBedForm,
  type BedFormErrors,
  type BedFormField
} from '../../../beds/utils/validateBedForm';

export interface GrowingSpaceCreateFormProps {
  readonly kind: GrowingSpaceKind;
  readonly locationId: string;
  readonly onCreated: (bedId: string) => void;
  readonly onClose: () => void;
}

function initialValues(
  profile: GrowingSpaceProfile,
  locationId: string
): BedFormData {
  return {
    name: '',
    shapeKind: profile.initialShape,
    width: '',
    height: '',
    diameter: '',
    depth: '',
    locationId,
    bedType: profile.fixedBedType ?? 'raised_bed',
    environment: ''
  };
}

function toBedTypeChoice(bedType: BedFormData['bedType']): BedTypeChoice {
  return bedType === 'in_ground' ? 'in_ground' : 'raised_bed';
}

export default function GrowingSpaceCreateForm({
  kind,
  locationId,
  onCreated,
  onClose
}: GrowingSpaceCreateFormProps): ReactElement {
  const profile = GROWING_SPACE_PROFILES[kind];
  const formId = useId();
  const { create } = useBedMutations();
  const { showErrorToast } = useToast();
  const submittingRef = useRef(false);
  const [values, setValues] = useState(() =>
    initialValues(profile, locationId)
  );
  const [errors, setErrors] = useState<BedFormErrors>({});

  const changeField = <K extends BedFormField>(
    field: K,
    value: BedFormData[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const changeShapeKind = (shapeKind: KnownBedShapeKind) => {
    setValues((prev) => applyShapeKindChange(prev, shapeKind));
    setErrors(withoutShapeErrors);
  };

  const handleCreateError = (error: unknown) => {
    const mapped = mapBedError(error, { shapeKind: values.shapeKind });
    if (mapped.isHandled && !mapped.isConflict) {
      setErrors(mapped.fieldErrors);
      return;
    }
    showErrorToast(t('bed.form.create_error'));
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (submittingRef.current || create.isPending) return;
    const result = validateBedForm(values);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    const newBedId = crypto.randomUUID();
    submittingRef.current = true;
    try {
      const created = await create.mutateAsync(
        buildCreateBedRequest(values, newBedId)
      );
      onCreated(created?.bed?.id ?? newBedId);
    } catch (error) {
      handleCreateError(error);
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <BedFormPanel
      titleKey={profile.createTitleKey}
      helpKey={profile.helpKey}
      closeLabelKey="bed.drawer.close"
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('bed.form.cancel')}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={create.isPending}
          >
            {create.isPending ? t('bed.form.submitting') : t('bed.form.submit')}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="bed-create-drawer__form"
        onSubmit={handleSubmit}
        noValidate
      >
        <BedEditField
          id={`${formId}-name`}
          type="text"
          labelKey={profile.nameLabelKey}
          placeholderKey={profile.namePlaceholderKey}
          value={values.name}
          error={errors.name}
          onChange={(value) => changeField('name', value)}
        />
        <BedShapeFields
          idPrefix={formId}
          profile={profile}
          values={values}
          errors={errors}
          onShapeKindChange={changeShapeKind}
          onFieldChange={changeField}
        />
        {profile.fixedBedType === null && (
          <BedTypeChoiceField
            idPrefix={formId}
            value={toBedTypeChoice(values.bedType)}
            onChange={(value) => changeField('bedType', value)}
          />
        )}
        <BedEnvironmentField
          idPrefix={formId}
          value={values.environment}
          error={errors.environment}
          onChange={(value) => changeField('environment', value)}
        />
      </form>
    </BedFormPanel>
  );
}
