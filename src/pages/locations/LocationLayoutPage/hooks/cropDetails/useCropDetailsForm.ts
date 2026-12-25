import '../../../../../i18n/messages/cropDetails';
import { t } from '../../../../../i18n/core/t';
import { findSowingLimitBreach } from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsLimits';
import { sharedValue } from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsValues';
import { isCalendarDate } from '../../../../../shared/utils/calendarDay';
import type { CorrectedValues } from '../layoutPlantingDraftCorrections';
import type { CropToCorrect } from '../plantingHistoryRecords';
import type { DetailedCrop } from './cropDetailsOf';
import type { SelectedCropDetails } from './selectedCropDetails';
import { sowingLimitMessage } from './sowingLimitMessage';
import {
  EMPTY_FORM,
  hasTouchedFields,
  type CropDetailsFormState,
  type CropFieldError
} from './useCropDetailsFormState';

interface UseCropDetailsFormParams {
  readonly state: CropDetailsFormState;
  readonly selected: Pick<SelectedCropDetails, 'cropIds' | 'crops'>;
  readonly today: string;
  readonly correctCrops: (
    crops: readonly CropToCorrect[],
    changes: CorrectedValues
  ) => void;
}

interface SowingDayControl {
  readonly value: string;
  readonly isMixed: boolean;
  readonly error: CropFieldError | undefined;
  readonly onChange: (day: string) => void;
}

export interface CropDetailsForm {
  readonly sowingDay: SowingDayControl;
  readonly today: string;
  readonly hasUnapplied: boolean;
  readonly apply: () => boolean;
  readonly discard: () => void;
}

function cropToCorrect({ crop, details }: DetailedCrop): CropToCorrect {
  const { sownAt, plantedAt, lastTransplantAt, version } = details;
  return {
    cropId: crop.id,
    cropName: crop.commonName,
    values: { sownAt },
    dates: { sownAt, plantedAt, lastTransplantAt },
    version
  };
}

function sowingDayError(
  sownAt: string | undefined,
  crops: readonly DetailedCrop[],
  today: string
): CropFieldError | null {
  if (sownAt === undefined) return null;
  if (!isCalendarDate(sownAt)) {
    return { message: t('cropDetails.sowingDay.required') };
  }
  const breach = findSowingLimitBreach(crops, sownAt);
  return breach && { message: sowingLimitMessage(breach, crops, today) };
}

export function useCropDetailsForm({
  state: { form, setForm },
  selected: { cropIds, crops },
  today,
  correctCrops
}: UseCropDetailsFormParams): CropDetailsForm {
  const isCurrent =
    cropIds.size > 0 && [...cropIds].every((id) => form.targetIds.has(id));
  if (!isCurrent && form !== EMPTY_FORM) setForm(EMPTY_FORM);
  const { touched, errors } = isCurrent ? form : EMPTY_FORM;

  const shared = sharedValue(crops.map(({ details }) => details.sownAt));
  const isMixed = shared?.isMixed ?? false;
  const savedDay = shared?.isMixed === false ? shared.value : '';

  const changeSowingDay = (day: string) =>
    setForm({
      targetIds: cropIds,
      touched: day === savedDay ? {} : { sownAt: day },
      errors: {}
    });

  const discard = () => setForm(EMPTY_FORM);

  const apply = (): boolean => {
    const error = sowingDayError(touched.sownAt, crops, today);
    if (error) {
      setForm((current) => ({ ...current, errors: { sownAt: error } }));
      return false;
    }
    correctCrops(crops.map(cropToCorrect), touched);
    discard();
    return true;
  };

  return {
    sowingDay: {
      value: touched.sownAt ?? savedDay,
      isMixed: isMixed && touched.sownAt === undefined,
      error: errors.sownAt,
      onChange: changeSowingDay
    },
    today,
    hasUnapplied: hasTouchedFields({ ...EMPTY_FORM, touched }),
    apply,
    discard
  };
}
