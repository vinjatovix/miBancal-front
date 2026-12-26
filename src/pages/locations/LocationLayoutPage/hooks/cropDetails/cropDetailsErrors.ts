import '../../../../../i18n/messages/cropDetails';
import { t } from '../../../../../i18n/core/t';
import { findSowingLimitBreach } from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsLimits';
import type { CropFieldError } from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { isCalendarDate } from '../../../../../shared/utils/calendarDay';
import type {
  CorrectedField,
  CorrectedValues
} from '../layoutPlantingDraftCorrections';
import type { DetailedCrop } from './cropDetailsOf';
import { sowingLimitMessage } from './sowingLimitMessage';

const VARIETY_MAX_LENGTH = 100;
const NOTES_MAX_LENGTH = 1000;

export type CropFieldErrors = Partial<Record<CorrectedField, CropFieldError>>;

interface CropsToCheck {
  readonly selected: readonly DetailedCrop[];
  readonly correctable: readonly DetailedCrop[];
}

function sowingDayMessage(
  sownAt: string | undefined,
  { selected, correctable }: CropsToCheck,
  today: string
): string | null {
  if (sownAt === undefined) return null;
  if (!isCalendarDate(sownAt)) return t('cropDetails.sowingDay.required');
  const breach = findSowingLimitBreach(correctable, sownAt);
  return breach && sowingLimitMessage(breach, selected, today);
}

function lengthMessage(
  text: string | null | undefined,
  maxLength: number,
  message: string
): string | null {
  return text && text.length > maxLength ? message : null;
}

export function findFieldErrors(
  { sownAt, variety, notes }: CorrectedValues,
  crops: CropsToCheck,
  today: string
): CropFieldErrors | null {
  const messages: readonly [CorrectedField, string | null][] = [
    ['sownAt', sowingDayMessage(sownAt, crops, today)],
    [
      'variety',
      lengthMessage(
        variety,
        VARIETY_MAX_LENGTH,
        t('cropDetails.variety.too_long')
      )
    ],
    [
      'notes',
      lengthMessage(notes, NOTES_MAX_LENGTH, t('cropDetails.notes.too_long'))
    ]
  ];
  const errors = messages.flatMap(([field, message]) =>
    message === null ? [] : [{ field, message }]
  );
  if (errors.length === 0) return null;
  return Object.fromEntries(
    errors.map(({ field, message }, index) => [
      field,
      { message, takesFocus: index === 0 }
    ])
  );
}
