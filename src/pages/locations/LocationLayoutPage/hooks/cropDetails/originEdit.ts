import {
  originOptionBlocks,
  type SowingFacts
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsBlocks';
import type {
  CropFieldError,
  CropFlagControl
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import {
  sharedFlag,
  sharedText
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsValues';
import type { CropOriginControl } from '../../../../../components/beds/layout/CropOriginFields/CropOriginFields';
import {
  ORIGIN_NOTICE_KINDS,
  type CropOriginNotice,
  type CropOriginNotices
} from '../../../../../components/beds/layout/CropOriginFields/cropOriginNotices';
import { t } from '../../../../../i18n/core/t';
import '../../../../../i18n/messages/cropDetails';
import {
  CROP_ORIGINS,
  cropOriginOf,
  effectiveOrigin,
  type CropOrigin
} from '../../../../../shared/utils/cropOrigin';
import type { BoughtSeedling } from '../../../../../types/PlantInstance/PlantInstance';
import type { CorrectedValues } from '../layoutPlantingDraftCorrections';
import type { DetailedCrop } from './cropDetailsOf';

export interface OriginEdit {
  readonly origin?: CropOrigin;
  readonly plantedAt?: string;
  readonly sownAtEstimated?: boolean;
}

export type OriginFields = Omit<CropOriginControl, 'blockReason'>;

interface OriginContext {
  readonly edit: OriginEdit | undefined;
  readonly sowingDay: string | undefined;
  readonly today: string;
}

interface OriginFieldsParams extends OriginContext {
  readonly crops: readonly DetailedCrop[];
  readonly dayError: CropFieldError | undefined;
  readonly onEdit: (edit: OriginEdit | undefined) => void;
}

interface CropWithOrigin extends DetailedCrop {
  readonly origin: CropOrigin;
}

function originAfter(
  { details }: DetailedCrop,
  { edit, sowingDay, today }: OriginContext
): CropOrigin {
  const savedOrigin = cropOriginOf(details);
  if (!edit && sowingDay === undefined) return savedOrigin;
  return effectiveOrigin(
    edit?.origin ?? savedOrigin,
    sowingDay ?? details.sownAt,
    today
  );
}

function editedSeedling(
  current: BoughtSeedling | null,
  { origin, plantedAt, sownAtEstimated }: OriginEdit
): BoughtSeedling | undefined {
  if (!origin && !current) return undefined;
  const isEstimated = sownAtEstimated ?? current?.sownAtEstimated;
  return {
    plantedAt: plantedAt ?? current?.plantedAt ?? '',
    ...(isEstimated && { sownAtEstimated: true })
  };
}

function seedlingChange(
  { boughtSeedling }: DetailedCrop['details'],
  edit: OriginEdit | undefined
): Pick<CorrectedValues, 'boughtSeedling'> {
  if (!edit) return {};
  const leavesSeedling =
    edit.origin !== undefined && edit.origin !== CROP_ORIGINS.boughtSeedling;
  if (!leavesSeedling) {
    return { boughtSeedling: editedSeedling(boughtSeedling, edit) };
  }
  return boughtSeedling ? { boughtSeedling: null } : {};
}

export function originChanges(
  crop: DetailedCrop,
  context: OriginContext
): Pick<CorrectedValues, 'sownHere' | 'boughtSeedling'> {
  const sownHere = originAfter(crop, context) === CROP_ORIGINS.seed;
  return {
    ...(sownHere !== crop.details.sownHere && { sownHere }),
    ...seedlingChange(crop.details, context.edit)
  };
}

function sharedOrigin(origins: readonly CropOrigin[]): CropOrigin | null {
  const [first = null, ...others] = origins;
  return others.every((origin) => origin === first) ? first : null;
}

export function chosenOrigin(
  crops: readonly DetailedCrop[],
  edit: OriginEdit | undefined
): CropOrigin | null {
  return (
    edit?.origin ??
    sharedOrigin(crops.map(({ details }) => cropOriginOf(details)))
  );
}

function sowingFactsOf(
  crops: readonly DetailedCrop[],
  { sowingDay, today }: OriginContext
): SowingFacts {
  return {
    hasSeedOfHole: crops.some(({ details }) => details.holeId !== null),
    hasFutureSowing: crops.some(
      ({ details }) => (sowingDay ?? details.sownAt) > today
    )
  };
}

function sowingNotice(
  crops: readonly CropWithOrigin[]
): readonly CropOriginNotice[] {
  const newlySown = crops.filter(
    ({ origin, details, saved }) =>
      origin === CROP_ORIGINS.seed && !details.sownHere && !saved?.sownHere
  );
  if (newlySown.length === 0) return [];
  const isTransplanted = newlySown.some(
    ({ details }) => details.firstTransplantAt !== null
  );
  return [
    {
      kind: ORIGIN_NOTICE_KINDS.logsSowing,
      text: t(
        isTransplanted
          ? 'cropDetails.origin.first_bed_notice'
          : 'cropDetails.origin.seed_notice'
      )
    }
  ];
}

function leavesLogNotice(
  crops: readonly CropWithOrigin[],
  origin: CropOrigin
): readonly CropOriginNotice[] {
  const leavesLog =
    origin !== CROP_ORIGINS.seed &&
    crops.some((crop) => crop.saved?.sownHere && crop.origin === origin);
  return leavesLog
    ? [
        {
          kind: ORIGIN_NOTICE_KINDS.leavesLog,
          text: t('cropDetails.origin.leaves_log_notice')
        }
      ]
    : [];
}

function lotNotice(
  crops: readonly CropWithOrigin[],
  edit: OriginEdit | undefined
): readonly CropOriginNotice[] {
  const removesLot =
    edit?.origin === CROP_ORIGINS.boughtSeedling &&
    crops.some(({ details }) => details.seedLotId !== null);
  return removesLot
    ? [
        {
          kind: ORIGIN_NOTICE_KINDS.removesLot,
          text: t('cropDetails.seedling.removes_lot')
        }
      ]
    : [];
}

function originNotices(
  crops: readonly CropWithOrigin[],
  edit: OriginEdit | undefined
): CropOriginNotices {
  const noticesOf: Record<CropOrigin, readonly CropOriginNotice[]> = {
    [CROP_ORIGINS.seed]: sowingNotice(crops),
    [CROP_ORIGINS.boughtSeedling]: lotNotice(crops, edit),
    [CROP_ORIGINS.other]: []
  };
  return Object.fromEntries(
    Object.values(CROP_ORIGINS).flatMap((origin) => {
      const notices = [...leavesLogNotice(crops, origin), ...noticesOf[origin]];
      return notices.length > 0 ? [[origin, notices]] : [];
    })
  );
}

function withoutEmptyEdit(edit: OriginEdit): OriginEdit | undefined {
  const isEmpty = Object.values(edit).every((value) => value === undefined);
  return isEmpty ? undefined : edit;
}

function estimatedControl(
  seedlings: readonly (BoughtSeedling | null)[],
  touched: boolean | undefined,
  onTouch: (value: boolean | undefined) => void
): CropFlagControl {
  const saved = sharedFlag(
    seedlings.map((each) => Boolean(each?.sownAtEstimated))
  );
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

function showsSeedlingData(
  value: CropOrigin | null,
  crops: readonly CropWithOrigin[],
  edit: OriginEdit
): boolean {
  if (value !== null) return value === CROP_ORIGINS.boughtSeedling;
  const hasTouchedData =
    edit.plantedAt !== undefined || edit.sownAtEstimated !== undefined;
  return (
    hasTouchedData &&
    crops.some(({ origin }) => origin === CROP_ORIGINS.boughtSeedling)
  );
}

export function originFields({
  crops,
  dayError,
  onEdit,
  ...context
}: OriginFieldsParams): OriginFields {
  const { edit = {} } = context;
  const cropsAfter = crops.map((crop) => ({
    ...crop,
    origin: originAfter(crop, context)
  }));
  const value = sharedOrigin(cropsAfter.map(({ origin }) => origin));
  const isMixed = value === null && crops.length > 0;
  const seedlings = crops.map(({ details }) => details.boughtSeedling);
  const day = sharedText(seedlings.map((each) => each?.plantedAt ?? null));
  return {
    value,
    onChange: (origin) =>
      onEdit(
        origin === chosenOrigin(crops, undefined) ? undefined : { origin }
      ),
    hint: isMixed ? t('cropDetails.mixed') : undefined,
    optionBlocks: originOptionBlocks(sowingFactsOf(crops, context)),
    notices: originNotices(cropsAfter, context.edit),
    showsSeedling: showsSeedlingData(value, cropsAfter, edit),
    plantedDay: {
      value: edit.plantedAt ?? day.value,
      isMixed: day.isMixed && edit.plantedAt === undefined,
      error: dayError,
      onChange: (plantedAt) =>
        onEdit(
          withoutEmptyEdit({
            ...edit,
            plantedAt: plantedAt === day.value ? undefined : plantedAt
          })
        )
    },
    estimated: estimatedControl(
      seedlings,
      edit.sownAtEstimated,
      (sownAtEstimated) =>
        onEdit(withoutEmptyEdit({ ...edit, sownAtEstimated }))
    )
  };
}
