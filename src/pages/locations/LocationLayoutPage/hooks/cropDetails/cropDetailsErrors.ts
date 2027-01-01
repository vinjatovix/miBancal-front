import '../../../../../i18n/messages/cropDetails';
import { t } from '../../../../../i18n/core/t';
import {
  findPlantingLimitBreach,
  findSowingLimitBreach,
  NURSERY_MAX_LENGTH
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsLimits';
import type { CropFieldError } from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { isCalendarDate } from '../../../../../shared/utils/calendarDay';
import type { CorrectionTarget } from './correctionTargets';
import type { DetailedCrop } from './cropDetailsOf';
import { plantingLimitMessage, sowingLimitMessage } from './cropLimitMessage';
import type { TypedField } from './touchedFields';

const VARIETY_MAX_LENGTH = 100;
const NOTES_MAX_LENGTH = 1000;

type FieldWithError = TypedField | 'plantedAt' | 'nursery';

export type CropFieldErrors = Partial<Record<FieldWithError, CropFieldError>>;

interface CorrectedCrop extends DetailedCrop {
  readonly isSowingDayCorrected: boolean;
}

function correctedCrop({ crop, changes }: CorrectionTarget): CorrectedCrop {
  return {
    ...crop,
    details: { ...crop.details, ...changes },
    isSowingDayCorrected: changes.sownAt !== undefined
  };
}

function hasNewPlantingDay({ crop, changes }: CorrectionTarget): boolean {
  const { boughtSeedling } = changes;
  return (
    Boolean(boughtSeedling) &&
    boughtSeedling?.plantedAt !== crop.details.boughtSeedling?.plantedAt
  );
}

function sowingDayMessage(
  targets: readonly CorrectionTarget[],
  today: string
): string | null {
  const corrected = targets.filter(
    ({ changes }) => changes.sownAt !== undefined
  );
  const sownAt = corrected[0]?.changes.sownAt;
  if (sownAt === undefined) return null;
  if (!isCalendarDate(sownAt)) return t('cropDetails.sowingDay.required');
  const breach = findSowingLimitBreach(corrected.map(correctedCrop), sownAt);
  return breach && sowingLimitMessage(breach, cropsOf(targets), today);
}

function plantingDayMessage(
  targets: readonly CorrectionTarget[],
  today: string
): string | null {
  const corrected = targets.filter(hasNewPlantingDay);
  const isMissing = corrected.some(
    ({ changes }) => !isCalendarDate(changes.boughtSeedling?.plantedAt ?? '')
  );
  if (isMissing) return t('cropDetails.plantedDay.required');
  const breach = findPlantingLimitBreach(corrected.map(correctedCrop));
  return breach && plantingLimitMessage(breach, cropsOf(targets), today);
}

function cropsOf(
  targets: readonly CorrectionTarget[]
): readonly DetailedCrop[] {
  return targets.map(({ crop }) => crop);
}

function lengthMessage(
  targets: readonly CorrectionTarget[],
  textOf: (changes: CorrectionTarget['changes']) => string | null | undefined,
  maxLength: number,
  message: string
): string | null {
  const isTooLong = targets.some(
    ({ changes }) => (textOf(changes)?.length ?? 0) > maxLength
  );
  return isTooLong ? message : null;
}

export function findFieldErrors(
  targets: readonly CorrectionTarget[],
  today: string
): CropFieldErrors | null {
  const messages: readonly [FieldWithError, string | null][] = [
    ['sownAt', sowingDayMessage(targets, today)],
    ['plantedAt', plantingDayMessage(targets, today)],
    [
      'nursery',
      lengthMessage(
        targets,
        ({ boughtSeedling }) => boughtSeedling?.nursery,
        NURSERY_MAX_LENGTH,
        t('cropDetails.nursery.too_long')
      )
    ],
    [
      'variety',
      lengthMessage(
        targets,
        ({ variety }) => variety,
        VARIETY_MAX_LENGTH,
        t('cropDetails.variety.too_long')
      )
    ],
    [
      'notes',
      lengthMessage(
        targets,
        ({ notes }) => notes,
        NOTES_MAX_LENGTH,
        t('cropDetails.notes.too_long')
      )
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
