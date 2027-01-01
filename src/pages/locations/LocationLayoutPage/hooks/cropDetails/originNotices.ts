import {
  ORIGIN_NOTICE_KINDS,
  type CropOriginNotice,
  type CropOriginNotices
} from '../../../../../components/beds/layout/CropOriginFields/cropOriginNotices';
import { t } from '../../../../../i18n/core/t';
import '../../../../../i18n/messages/cropDetails';
import {
  hasDayStartedOnEarth,
  isCalendarDate
} from '../../../../../shared/utils/calendarDay';
import {
  CROP_ORIGINS,
  type CropOrigin
} from '../../../../../shared/utils/cropOrigin';
import type { BoughtSeedling } from '../../../../../types/PlantInstance/PlantInstance';
import { isSameValue } from '../layoutPlantingDraftCorrections';
import type { CropWithOrigin, OriginEdit } from './originEditTypes';

type LoggingKind =
  | typeof ORIGIN_NOTICE_KINDS.logsSowing
  | typeof ORIGIN_NOTICE_KINDS.logsPlanting;

function loggedNotice(
  kind: LoggingKind,
  loggedCrops: readonly CropWithOrigin[]
): readonly CropOriginNotice[] {
  if (loggedCrops.length === 0) return [];
  const isTransplanted = loggedCrops.some(
    ({ details }) => details.firstTransplantAt !== null
  );
  return [
    {
      kind,
      text: t(
        isTransplanted
          ? 'cropDetails.origin.first_bed_notice'
          : 'cropDetails.origin.seed_notice'
      )
    }
  ];
}

function sowingNotice(
  crops: readonly CropWithOrigin[]
): readonly CropOriginNotice[] {
  return loggedNotice(
    ORIGIN_NOTICE_KINDS.logsSowing,
    crops.filter(
      ({ origin, details, saved }) =>
        origin === CROP_ORIGINS.seed && !details.sownHere && !saved?.sownHere
    )
  );
}

function hasStarted(seedling: BoughtSeedling | null | undefined): boolean {
  return Boolean(seedling && hasDayStartedOnEarth(seedling.plantedAt));
}

function isPlanned(seedling: BoughtSeedling | null | undefined): boolean {
  return Boolean(
    seedling && isCalendarDate(seedling.plantedAt) && !hasStarted(seedling)
  );
}

function isSeedlingChanged({
  seedling,
  details,
  saved
}: CropWithOrigin): boolean {
  return (
    !isSameValue(seedling, details.boughtSeedling) &&
    !isSameValue(seedling, saved?.boughtSeedling)
  );
}

function plantingNotice(
  crops: readonly CropWithOrigin[]
): readonly CropOriginNotice[] {
  return loggedNotice(
    ORIGIN_NOTICE_KINDS.logsPlanting,
    crops.filter((crop) => hasStarted(crop.seedling) && isSeedlingChanged(crop))
  );
}

function waitsPlantingNotice(
  crops: readonly CropWithOrigin[]
): readonly CropOriginNotice[] {
  return crops.some(
    (crop) => isPlanned(crop.seedling) && isSeedlingChanged(crop)
  )
    ? [
        {
          kind: ORIGIN_NOTICE_KINDS.waitsPlanting,
          text: t('cropDetails.origin.waits_planting_notice')
        }
      ]
    : [];
}

function leavesPlantingLog({ seedling, saved }: CropWithOrigin): boolean {
  return (
    hasStarted(saved?.boughtSeedling) && (!seedling || isPlanned(seedling))
  );
}

function leavesPlantingLogNotice(
  crops: readonly CropWithOrigin[],
  origin: CropOrigin
): readonly CropOriginNotice[] {
  return crops.some((crop) => crop.origin === origin && leavesPlantingLog(crop))
    ? [
        {
          kind: ORIGIN_NOTICE_KINDS.leavesPlantingLog,
          text: t('cropDetails.origin.leaves_planting_log_notice')
        }
      ]
    : [];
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

export function originNotices(
  crops: readonly CropWithOrigin[],
  edit: OriginEdit | undefined
): CropOriginNotices {
  const noticesOf: Record<CropOrigin, readonly CropOriginNotice[]> = {
    [CROP_ORIGINS.seed]: sowingNotice(crops),
    [CROP_ORIGINS.boughtSeedling]: [
      ...plantingNotice(crops),
      ...waitsPlantingNotice(crops),
      ...lotNotice(crops, edit)
    ],
    [CROP_ORIGINS.other]: []
  };
  return Object.fromEntries(
    Object.values(CROP_ORIGINS).flatMap((origin) => {
      const notices = [
        ...leavesLogNotice(crops, origin),
        ...leavesPlantingLogNotice(crops, origin),
        ...noticesOf[origin]
      ];
      return notices.length > 0 ? [[origin, notices]] : [];
    })
  );
}
