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
import { t } from '../../../../../i18n/core/t';
import '../../../../../i18n/messages/cropDetails';
import {
  CROP_ORIGINS,
  cropOriginOf,
  effectiveOrigin,
  nurseryOf,
  type CropOrigin
} from '../../../../../shared/utils/cropOrigin';
import type { BoughtSeedling } from '../../../../../types/PlantInstance/PlantInstance';
import type { CorrectedValues } from '../layoutPlantingDraftCorrections';
import type { DetailedCrop } from './cropDetailsOf';
import { cropTextControl } from './cropTextControl';
import type { CropWithOrigin, OriginEdit } from './originEditTypes';
import { originNotices } from './originNotices';

export type OriginFields = Omit<CropOriginControl, 'blockReason'>;

interface OriginContext {
  readonly edit: OriginEdit | undefined;
  readonly sowingDay: string | undefined;
  readonly today: string;
}

interface OriginFieldsParams extends OriginContext {
  readonly crops: readonly DetailedCrop[];
  readonly dayError: CropFieldError | undefined;
  readonly nurseryError: CropFieldError | undefined;
  readonly onEdit: (edit: OriginEdit | undefined) => void;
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
  { origin, plantedAt, sownAtEstimated, nursery }: OriginEdit
): BoughtSeedling | undefined {
  if (!origin && !current) return undefined;
  const isEstimated = sownAtEstimated ?? current?.sownAtEstimated;
  const nurseryName = nurseryOf(nursery ?? current?.nursery ?? '');
  return {
    plantedAt: plantedAt ?? current?.plantedAt ?? '',
    ...(isEstimated && { sownAtEstimated: true }),
    ...(nurseryName && { nursery: nurseryName })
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

function seedlingAfter(
  { details }: DetailedCrop,
  edit: OriginEdit | undefined
): BoughtSeedling | null {
  const { boughtSeedling = details.boughtSeedling } = seedlingChange(
    details,
    edit
  );
  return boughtSeedling;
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
    edit.plantedAt !== undefined ||
    edit.sownAtEstimated !== undefined ||
    edit.nursery !== undefined;
  return (
    hasTouchedData &&
    crops.some(({ origin }) => origin === CROP_ORIGINS.boughtSeedling)
  );
}

export function originFields({
  crops,
  dayError,
  nurseryError,
  onEdit,
  ...context
}: OriginFieldsParams): OriginFields {
  const { edit = {} } = context;
  const cropsAfter = crops.map((crop) => ({
    ...crop,
    origin: originAfter(crop, context),
    seedling: seedlingAfter(crop, context.edit)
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
    ),
    nursery: cropTextControl({
      saved: sharedText(seedlings.map((each) => each?.nursery ?? null)),
      touched: edit.nursery,
      error: nurseryError,
      onTouch: (nursery) => onEdit(withoutEmptyEdit({ ...edit, nursery }))
    })
  };
}
