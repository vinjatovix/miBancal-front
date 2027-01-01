import type {
  CropFieldControl,
  CropTextControl
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { sharedText } from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsValues';
import { CROP_ORIGINS } from '../../../../../shared/utils/cropOrigin';
import {
  correctionRecord,
  type CropToCorrect
} from '../plantingHistoryRecords';
import { correctionTargets, cropToCorrect } from './correctionTargets';
import { findFieldErrors } from './cropDetailsErrors';
import {
  chosenOrigin,
  originFields,
  type OriginEdit,
  type OriginFields
} from './originEdit';
import type { SelectedCropDetails } from './selectedCropDetails';
import type { TypedField } from './touchedFields';
import {
  EMPTY_FORM,
  hasTouchedFields,
  type CropDetailsFormState
} from './useCropDetailsFormState';
import {
  LOSS_CAUSES,
  useLostCorrectionsNotice
} from './useLostCorrectionsNotice';

interface UseCropDetailsFormParams {
  readonly state: CropDetailsFormState;
  readonly selected: Pick<SelectedCropDetails, 'cropIds' | 'crops'>;
  readonly today: string;
  readonly correctCrops: (crops: readonly CropToCorrect[]) => void;
}

export interface CropDetailsForm {
  readonly sowingDay: CropFieldControl;
  readonly origin: OriginFields;
  readonly seedLot: CropFieldControl;
  readonly variety: CropTextControl;
  readonly notes: CropTextControl;
  readonly today: string;
  readonly hasUnapplied: boolean;
  readonly correctedCropIds: ReadonlySet<string>;
  readonly apply: () => boolean;
  readonly discard: () => void;
}

function withoutFields<T extends object>(
  values: T,
  ...fields: readonly (keyof T)[]
): T {
  const rest = { ...values };
  for (const field of fields) delete rest[field];
  return rest;
}

export function useCropDetailsForm({
  state: { form, setForm },
  selected: { cropIds, crops },
  today,
  correctCrops
}: UseCropDetailsFormParams): CropDetailsForm {
  const notifyLost = useLostCorrectionsNotice(LOSS_CAUSES.changedElsewhere);
  const isCurrent =
    cropIds.size > 0 && [...cropIds].every((id) => form.targetIds.has(id));
  if (!isCurrent && form !== EMPTY_FORM) setForm(EMPTY_FORM);
  const { touched, cropsAtFirstTouch, errors } = isCurrent ? form : EMPTY_FORM;

  const savedTextOf = (field: TypedField) =>
    sharedText(crops.map(({ details }) => details[field]));

  const touch = (field: TypedField, value: string | undefined) =>
    setForm({
      targetIds: cropIds,
      touched:
        value === undefined
          ? withoutFields(touched, field)
          : { ...touched, [field]: value },
      cropsAtFirstTouch:
        value === undefined
          ? withoutFields(cropsAtFirstTouch, field)
          : { [field]: crops, ...cropsAtFirstTouch },
      errors: withoutFields(errors, field)
    });

  const editOrigin = (edit: OriginEdit | undefined) => {
    const admitsLot = chosenOrigin(crops, edit) !== CROP_ORIGINS.boughtSeedling;
    const firstTouch = admitsLot
      ? cropsAtFirstTouch
      : withoutFields(cropsAtFirstTouch, 'seedLotId');
    const typed = admitsLot ? touched : withoutFields(touched, 'seedLotId');
    setForm({
      targetIds: cropIds,
      touched: edit
        ? { ...typed, origin: edit }
        : withoutFields(typed, 'origin'),
      cropsAtFirstTouch: edit
        ? { boughtSeedling: crops, sownHere: crops, ...firstTouch }
        : withoutFields(firstTouch, 'boughtSeedling', 'sownHere'),
      errors: withoutFields(errors, 'plantedAt')
    });
  };

  const controlOf = (
    field: TypedField,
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

  const targets = correctionTargets(crops, touched, cropsAtFirstTouch, today);
  const found = findFieldErrors(targets, today);
  const corrections = found
    ? undefined
    : correctionRecord(targets.map(cropToCorrect))?.corrections;

  const apply = (): boolean => {
    if (found) {
      setForm((current) => ({ ...current, errors: found }));
      return false;
    }
    correctCrops(targets.map(cropToCorrect));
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
    origin: originFields({
      crops,
      edit: touched.origin,
      sowingDay: touched.sownAt,
      today,
      dayError: errors.plantedAt,
      onEdit: editOrigin
    }),
    seedLot: controlOf('seedLotId', { isEmptyAChoice: true }),
    variety: textControlOf('variety'),
    notes: textControlOf('notes'),
    today,
    hasUnapplied: hasTouchedFields({ touched }),
    correctedCropIds: new Set(corrections?.map(({ cropId }) => cropId)),
    apply,
    discard
  };
}
