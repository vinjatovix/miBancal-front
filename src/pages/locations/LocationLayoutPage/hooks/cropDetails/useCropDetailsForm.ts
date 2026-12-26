import type {
  CropFieldControl,
  CropTextControl
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { sharedText } from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsValues';
import {
  fieldsOf,
  onlyFields,
  type CorrectedField,
  type CorrectedValues
} from '../layoutPlantingDraftCorrections';
import type { CropToCorrect } from '../plantingHistoryRecords';
import { fieldsChangedElsewhere } from './changedElsewhere';
import { findFieldErrors } from './cropDetailsErrors';
import type { DetailedCrop } from './cropDetailsOf';
import type { SelectedCropDetails } from './selectedCropDetails';
import {
  EMPTY_FORM,
  hasTouchedFields,
  type CropDetailsFormState,
  type TouchedFields
} from './useCropDetailsFormState';
import { useLostCorrectionsNotice } from './useLostCorrectionsNotice';

interface UseCropDetailsFormParams {
  readonly state: CropDetailsFormState;
  readonly selected: Pick<SelectedCropDetails, 'cropIds' | 'crops'>;
  readonly today: string;
  readonly correctCrops: (
    crops: readonly CropToCorrect[],
    changes: CorrectedValues
  ) => void;
}

export interface CropDetailsForm {
  readonly sowingDay: CropFieldControl;
  readonly seedLot: CropFieldControl;
  readonly variety: CropTextControl;
  readonly notes: CropTextControl;
  readonly today: string;
  readonly hasUnapplied: boolean;
  readonly apply: () => boolean;
  readonly discard: () => void;
}

function cropToCorrect(
  { crop, details }: DetailedCrop,
  changedElsewhere: readonly CorrectedField[]
): CropToCorrect {
  const { sownAt, seedLotId, variety, notes } = details;
  const { plantedAt, lastTransplantAt, version } = details;
  return {
    cropId: crop.id,
    cropName: crop.commonName,
    values: { sownAt, seedLotId, variety, notes },
    changedElsewhere,
    dates: { sownAt, plantedAt, lastTransplantAt },
    version
  };
}

function correctedValuesOf(touched: TouchedFields): CorrectedValues {
  const { seedLotId, variety, notes } = touched;
  return {
    ...touched,
    ...(seedLotId !== undefined && { seedLotId: seedLotId || null }),
    ...(variety !== undefined && { variety: variety.trim() || null }),
    ...(notes !== undefined && { notes: notes.trim() ? notes : null })
  };
}

function withoutField<T extends Partial<Record<CorrectedField, unknown>>>(
  values: T,
  field: CorrectedField
): T {
  const rest = { ...values };
  delete rest[field];
  return rest;
}

export function useCropDetailsForm({
  state: { form, setForm },
  selected: { cropIds, crops },
  today,
  correctCrops
}: UseCropDetailsFormParams): CropDetailsForm {
  const notifyLost = useLostCorrectionsNotice();
  const isCurrent =
    cropIds.size > 0 && [...cropIds].every((id) => form.targetIds.has(id));
  if (!isCurrent && form !== EMPTY_FORM) setForm(EMPTY_FORM);
  const { touched, cropsAtFirstTouch, errors } = isCurrent ? form : EMPTY_FORM;

  const savedTextOf = (field: CorrectedField) =>
    sharedText(crops.map(({ details }) => details[field]));

  const touch = (field: CorrectedField, value: string | undefined) =>
    setForm({
      targetIds: cropIds,
      touched:
        value === undefined
          ? withoutField(touched, field)
          : { ...touched, [field]: value },
      cropsAtFirstTouch:
        value === undefined
          ? withoutField(cropsAtFirstTouch, field)
          : { [field]: crops, ...cropsAtFirstTouch },
      errors: withoutField(errors, field)
    });

  const controlOf = (
    field: CorrectedField,
    { isEmptyAChoice = false } = {}
  ): CropFieldControl => {
    const saved = savedTextOf(field);
    const isInitial = (value: string) =>
      value === saved.value && !(saved.isMixed && isEmptyAChoice);
    return {
      value: touched[field] ?? saved.value,
      isMixed: saved.isMixed && touched[field] === undefined,
      error: errors[field],
      onChange: (value) => touch(field, isInitial(value) ? undefined : value)
    };
  };

  const textControlOf = (field: 'variety' | 'notes'): CropTextControl => {
    const control = controlOf(field);
    if (!savedTextOf(field).isMixed) return control;
    const isPending = touched[field]?.trim() === '';
    return {
      ...control,
      value: isPending ? '' : control.value,
      onChange: (value) => {
        if (value.trim()) touch(field, value);
        else if (!isPending) touch(field, undefined);
      },
      eraseAll: {
        isPending,
        onToggle: () => touch(field, isPending ? undefined : '')
      }
    };
  };

  const discard = () => setForm(EMPTY_FORM);

  const apply = (): boolean => {
    const changes = correctedValuesOf(touched);
    const targets = crops.map((crop) => ({
      crop,
      lostFields: fieldsChangedElsewhere(crop, changes, cropsAtFirstTouch)
    }));
    const correctableCrops = (field: CorrectedField) =>
      targets
        .filter(({ lostFields }) => !lostFields.includes(field))
        .map(({ crop }) => crop);
    const applicable = onlyFields(
      changes,
      fieldsOf(changes).filter((field) => correctableCrops(field).length > 0)
    );
    const found = findFieldErrors(
      applicable,
      { selected: crops, correctable: correctableCrops('sownAt') },
      today
    );
    if (found) {
      setForm((current) => ({ ...current, errors: found }));
      return false;
    }
    correctCrops(
      targets.map(({ crop, lostFields }) => cropToCorrect(crop, lostFields)),
      applicable
    );
    notifyLost(
      targets
        .filter(({ lostFields }) => lostFields.length > 0)
        .map(({ crop, lostFields }) => ({
          cropName: crop.crop.commonName,
          fields: lostFields
        }))
    );
    discard();
    return true;
  };

  return {
    sowingDay: controlOf('sownAt'),
    seedLot: controlOf('seedLotId', { isEmptyAChoice: true }),
    variety: textControlOf('variety'),
    notes: textControlOf('notes'),
    today,
    hasUnapplied: hasTouchedFields({ touched }),
    apply,
    discard
  };
}
