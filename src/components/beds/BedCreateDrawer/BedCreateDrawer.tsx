import { useState, type SubmitEvent, type ReactElement } from 'react';
import { useQuery } from '@tanstack/react-query';

import { t } from '../../../i18n/core/t';
import { useBedMutations } from '../../../pages/beds/hooks/useBedMutations';
import { mapBedError } from '../../../pages/beds/utils/mapBedError';
import {
  applyShapeKindChange,
  withoutShapeErrors
} from '../../../pages/beds/utils/applyShapeKindChange';
import { buildCreateBedRequest } from '../../../pages/beds/utils/buildCreateBedRequest';
import {
  validateBedForm,
  type BedFormErrors,
  type BedFormField
} from '../../../pages/beds/utils/validateBedForm';
import type { BedFormData } from '../../../pages/beds/utils/bedFormShape';
import type { KnownBedShapeKind } from '../../../types/Bed/BedShape';
import BedEditField from '../BedEditDrawer/BedEditField';
import BedClassificationFields from '../BedForm/BedClassificationFields';
import BedShapeFields from '../BedForm/BedShapeFields';
import { profileForBedType } from '../BedForm/growingSpaceProfiles';
import LocationQuickCreateModal from '../LocationQuickCreateModal/LocationQuickCreateModal';
import { getLocationList } from '../../../services/locations.service';
import type { LocationListRequest } from '../../../services/locationListQuery';
import { useAuth } from '../../../shared/auth/useAuth';
import Button from '../../../shared/components/Button/Button';
import Drawer from '../../../shared/components/Drawer/Drawer';
import { locationKeys } from '../../../shared/reactQuery/locationKeys';
import { useToast } from '../../../shared/toast/useToast';

import '../BedFormPanel/bedFormPanel.css';

export interface BedCreateDrawerProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onCreated: (bedId: string) => void;
  readonly initialLocationId?: string;
}

const LOCATIONS_REQUEST: LocationListRequest = {
  pagination: { page: 1, limit: 100 },
  sort: { field: 'name', direction: 'asc' }
};

function emptyForm(locationId?: string): BedFormData {
  return {
    name: '',
    shapeKind: 'rectangle',
    width: '',
    height: '',
    diameter: '',
    depth: '',
    locationId: locationId ?? '',
    bedType: '',
    environment: ''
  };
}

export default function BedCreateDrawer({
  isOpen,
  onClose,
  onCreated,
  initialLocationId
}: BedCreateDrawerProps): ReactElement | null {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const { create } = useBedMutations();
  const { showErrorToast } = useToast();

  const [values, setValues] = useState(() => emptyForm(initialLocationId));
  const [errors, setErrors] = useState<BedFormErrors>({});
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  const { data: locationsResponse } = useQuery({
    queryKey: locationKeys.list(userId, LOCATIONS_REQUEST),
    queryFn: () => getLocationList(LOCATIONS_REQUEST),
    enabled: Boolean(userId && isOpen)
  });

  const locations = locationsResponse?.data ?? [];

  const changeField = <K extends BedFormField>(
    field: K,
    value: BedFormData[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const changeShapeKind = (kind: KnownBedShapeKind) => {
    setValues((prev) => applyShapeKindChange(prev, kind));
    setErrors(withoutShapeErrors);
  };

  const handleClose = () => {
    setValues(emptyForm(initialLocationId));
    setErrors({});
    setIsLocationModalOpen(false);
    onClose();
  };

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    const result = validateBedForm(values);

    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    const newBedId = crypto.randomUUID();
    try {
      const created = await create.mutateAsync(
        buildCreateBedRequest(values, newBedId)
      );

      onCreated(created?.bed?.id ?? newBedId);
      onClose();
    } catch (error) {
      const mapped = mapBedError(error, { shapeKind: values.shapeKind });
      if (mapped.isHandled) {
        setErrors(mapped.fieldErrors);
        return;
      }
      showErrorToast(error, t('bed.list.error'));
    }
  };

  const handleLocationCreated = (newLocId?: string) => {
    if (newLocId) {
      changeField('locationId', newLocId);
    }
    setIsLocationModalOpen(false);
  };

  return (
    <>
      <Drawer
        isOpen={isOpen}
        onClose={handleClose}
        position="right"
        width={480}
      >
        {isOpen && (
          <dialog
            className="bed-create-drawer__dialog"
            open
            aria-modal="true"
            aria-labelledby="bed-drawer-title"
          >
            <div className="bed-create-drawer__header">
              <div className="bed-create-drawer__title-group">
                <h2 id="bed-drawer-title" className="bed-create-drawer__title">
                  {t('bed.drawer.title')}
                </h2>
                <p className="bed-create-drawer__subtitle">
                  {t('bed.drawer.subtitle')}
                </p>
              </div>
              <Button
                variant="neutral"
                size="sm"
                icon="close"
                aria-label={t('bed.drawer.close')}
                onClick={handleClose}
              />
            </div>

            <form
              id="bed-create-form"
              className="bed-create-drawer__form"
              onSubmit={handleSubmit}
              noValidate
            >
              <BedEditField
                id="bed-name"
                type="text"
                labelKey="bed.form.name_label"
                placeholderKey="bed.form.name_placeholder"
                value={values.name}
                error={errors.name}
                onChange={(value) => changeField('name', value)}
              />

              <BedShapeFields
                idPrefix="bed"
                profile={profileForBedType(values.bedType)}
                values={values}
                errors={errors}
                onShapeKindChange={changeShapeKind}
                onFieldChange={changeField}
              />

              <BedClassificationFields
                idPrefix="bed"
                bedType={values.bedType}
                environment={values.environment}
                onChange={changeField}
              />

              <div className="bed-create-drawer__field">
                <label
                  htmlFor="bed-location"
                  className="bed-create-drawer__label"
                >
                  {t('bed.form.location_label')}
                </label>
                <select
                  id="bed-location"
                  className={`bed-create-drawer__select ${
                    errors.locationId ? 'bed-create-drawer__select--error' : ''
                  }`}
                  value={values.locationId}
                  onChange={(e) => changeField('locationId', e.target.value)}
                >
                  <option value="">
                    {t('bed.form.location_select_placeholder')}
                  </option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
                {errors.locationId && (
                  <span className="bed-create-drawer__error-text">
                    {t(errors.locationId as Parameters<typeof t>[0])}
                  </span>
                )}
                <div className="bed-create-drawer__location-actions">
                  <Button
                    type="button"
                    variant="neutral"
                    size="sm"
                    onClick={() => setIsLocationModalOpen(true)}
                  >
                    {t('bed.form.location_create_action')}
                  </Button>
                </div>
              </div>
            </form>

            <div className="bed-create-drawer__footer">
              <Button type="button" variant="secondary" onClick={handleClose}>
                {t('bed.form.cancel')}
              </Button>
              <Button
                type="submit"
                form="bed-create-form"
                variant="primary"
                disabled={create.isPending}
              >
                {create.isPending
                  ? t('bed.form.submitting')
                  : t('bed.form.submit')}
              </Button>
            </div>
          </dialog>
        )}
      </Drawer>

      <LocationQuickCreateModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onCreated={handleLocationCreated}
      />
    </>
  );
}
