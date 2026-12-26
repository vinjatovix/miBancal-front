import type {
  CropFieldControl,
  CropFieldError,
  CropFlagControl
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import {
  sharedFlag,
  sharedText
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsValues';
import type { BoughtSeedling } from '../../../../../types/PlantInstance/PlantInstance';
import type { DetailedCrop } from './cropDetailsOf';

export interface SeedlingEdit {
  readonly isMarked?: boolean;
  readonly plantedAt?: string;
  readonly sownAtEstimated?: boolean;
}

export interface SeedlingFields {
  readonly mark: CropFlagControl;
  readonly showsData: boolean;
  readonly plantedDay: CropFieldControl;
  readonly estimated: CropFlagControl;
  readonly removesLot: boolean;
}

interface SeedlingFieldsParams {
  readonly crops: readonly DetailedCrop[];
  readonly edit: SeedlingEdit | undefined;
  readonly dayError: CropFieldError | undefined;
  readonly onEdit: (edit: SeedlingEdit | undefined) => void;
}

export function editedSeedling(
  current: BoughtSeedling | null,
  edit: SeedlingEdit
): BoughtSeedling | null | undefined {
  if (edit.isMarked === false) return null;
  if (!edit.isMarked && !current) return undefined;
  const isEstimated = edit.sownAtEstimated ?? current?.sownAtEstimated;
  return {
    plantedAt: edit.plantedAt ?? current?.plantedAt ?? '',
    ...(isEstimated && { sownAtEstimated: true })
  };
}

function flagControl(
  values: readonly boolean[],
  touched: boolean | undefined,
  onTouch: (value: boolean | undefined) => void
): CropFlagControl {
  const saved = sharedFlag(values);
  const nextOf = (isChecked: boolean) => {
    if (saved.isMixed) return touched === false ? undefined : isChecked;
    return isChecked === saved.value ? undefined : isChecked;
  };
  return {
    isChecked: touched ?? saved.value,
    isMixed: saved.isMixed && touched === undefined,
    onChange: (isChecked) => onTouch(nextOf(isChecked))
  };
}

function withoutEmptyEdit(edit: SeedlingEdit): SeedlingEdit | undefined {
  const isEmpty = Object.values(edit).every((value) => value === undefined);
  return isEmpty ? undefined : edit;
}

export function seedlingFields({
  crops,
  edit = {},
  dayError,
  onEdit
}: SeedlingFieldsParams): SeedlingFields {
  const seedlings = crops.map(({ details }) => details.boughtSeedling);
  const day = sharedText(seedlings.map((each) => each?.plantedAt ?? null));
  const mark = flagControl(
    seedlings.map((each) => each !== null),
    edit.isMarked,
    (isMarked) => onEdit(withoutEmptyEdit({ isMarked }))
  );
  const hasTouchedData =
    edit.plantedAt !== undefined || edit.sownAtEstimated !== undefined;
  return {
    mark,
    showsData: mark.isChecked || (mark.isMixed && hasTouchedData),
    plantedDay: {
      value: edit.plantedAt ?? day.value,
      isMixed: day.isMixed && edit.plantedAt === undefined,
      error: dayError,
      onChange: (value) =>
        onEdit(
          withoutEmptyEdit({
            ...edit,
            plantedAt: value === day.value ? undefined : value
          })
        )
    },
    estimated: flagControl(
      seedlings.map((each) => Boolean(each?.sownAtEstimated)),
      edit.sownAtEstimated,
      (sownAtEstimated) =>
        onEdit(withoutEmptyEdit({ ...edit, sownAtEstimated }))
    ),
    removesLot:
      edit.isMarked === true &&
      crops.some(({ details }) => details.seedLotId !== null)
  };
}
