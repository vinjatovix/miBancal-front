import { useCallback, useMemo, useState } from 'react';

import {
  originOptionBlocks,
  type CropOriginBlocks
} from '../../../../components/beds/layout/CropDetailsCard/cropDetailsBlocks';
import { NURSERY_MAX_LENGTH } from '../../../../components/beds/layout/CropDetailsCard/cropDetailsLimits';
import type { CropFieldError } from '../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { CropOriginControl } from '../../../../components/beds/layout/CropOriginFields/CropOriginFields';
import {
  ORIGIN_NOTICE_KINDS,
  type CropOriginNotices
} from '../../../../components/beds/layout/CropOriginFields/cropOriginNotices';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import {
  formatCalendarDay,
  hasDayStartedOnEarth,
  isCalendarDate
} from '../../../../shared/utils/calendarDay';
import {
  CROP_ORIGINS,
  effectiveOrigin,
  nurseryOf,
  proposedOrigin,
  type CropOrigin
} from '../../../../shared/utils/cropOrigin';
import { SEEDBED_TYPE, type BedType } from '../../../../types/Bed/Bed';
import type { BoughtSeedling } from '../../../../types/PlantInstance/PlantInstance';
import { usePlantScopedState } from './usePlantScopedState';
import type { SowingDay } from './useSowingDay';

interface OriginChoice {
  readonly origin: CropOrigin | null;
  readonly plantedAt: string;
  readonly isEstimated: boolean;
}

const NO_CHOICE: OriginChoice = {
  origin: null,
  plantedAt: '',
  isEstimated: false
};

export interface UseNewCropOriginParams {
  readonly plant: { readonly id: string; readonly name: string } | null;
  readonly activeBed: { readonly bedType?: BedType } | null;
  readonly day: Pick<SowingDay, 'sowingDay' | 'today'>;
}

export interface StrokeOrigin {
  readonly originFor: (bedType?: BedType) => CropOrigin;
  readonly blockReasonFor: (bedType?: BedType) => string | undefined;
  readonly boughtSeedling: BoughtSeedling | null;
}

export interface NewCropOrigin {
  readonly stroke: StrokeOrigin;
  readonly blockReason: string | undefined;
  readonly control: CropOriginControl;
  readonly reset: () => void;
}

interface OriginDays {
  readonly sowingDay: string;
  readonly today: string;
}

function plantedDayMessage(
  plantedAt: string,
  { sowingDay, today }: OriginDays,
  plantName: string
): string | undefined {
  if (!isCalendarDate(plantedAt)) return t('cropDetails.plantedDay.required');
  if (plantedAt >= sowingDay) return undefined;
  return t('cropDetails.limit.planted_sown', {
    name: plantName,
    day: formatCalendarDay(sowingDay, today)
  });
}

function nurseryMessage(nursery: string): string | undefined {
  const { length } = nurseryOf(nursery) ?? '';
  return length > NURSERY_MAX_LENGTH
    ? t('cropDetails.nursery.too_long')
    : undefined;
}

function fieldError(message: string | undefined): CropFieldError | undefined {
  return message ? { message, takesFocus: false } : undefined;
}

function boughtSeedlingOf(
  { plantedAt, isEstimated }: OriginChoice,
  writtenNursery: string
): BoughtSeedling {
  const nursery = nurseryOf(writtenNursery);
  return {
    plantedAt,
    ...(isEstimated && { sownAtEstimated: true }),
    ...(nursery && { nursery })
  };
}

function logNotices(
  origin: CropOrigin | null,
  plantedAt: string
): CropOriginNotices {
  const text = t('cropDetails.origin.seed_notice');
  if (origin === CROP_ORIGINS.seed) {
    return { [origin]: [{ kind: ORIGIN_NOTICE_KINDS.logsSowing, text }] };
  }
  if (origin !== CROP_ORIGINS.boughtSeedling || !isCalendarDate(plantedAt)) {
    return {};
  }
  const notice = hasDayStartedOnEarth(plantedAt)
    ? { kind: ORIGIN_NOTICE_KINDS.logsPlanting, text }
    : {
        kind: ORIGIN_NOTICE_KINDS.waitsPlanting,
        text: t('cropDetails.origin.waits_planting_notice')
      };
  return { [origin]: [notice] };
}

function optionBlocksFor(
  bedType: BedType | undefined,
  { sowingDay, today }: OriginDays
): CropOriginBlocks {
  return originOptionBlocks({
    hasSeedOfHole: bedType === SEEDBED_TYPE,
    hasFutureSowing: sowingDay > today
  });
}

function isSeedlingInHole(
  bedType: BedType | undefined,
  origin: CropOrigin
): boolean {
  return bedType === SEEDBED_TYPE && origin === CROP_ORIGINS.boughtSeedling;
}

function strokeOriginOf(
  choice: OriginChoice,
  nursery: string,
  days: OriginDays,
  seedlingError: string | undefined
): StrokeOrigin {
  const { origin } = choice;
  const originFor = (bedType?: BedType): CropOrigin =>
    effectiveOrigin(
      origin ?? proposedOrigin(bedType),
      days.sowingDay,
      days.today
    );
  return {
    originFor,
    blockReasonFor: (bedType) =>
      isSeedlingInHole(bedType, originFor(bedType))
        ? t('cropDetails.origin.seedling_in_hole')
        : seedlingError,
    boughtSeedling:
      origin === CROP_ORIGINS.boughtSeedling
        ? boughtSeedlingOf(choice, nursery)
        : null
  };
}

export function useNewCropOrigin({
  plant,
  activeBed,
  day: { sowingDay, today }
}: UseNewCropOriginParams): NewCropOrigin {
  const [choice, setChoice, resetChoice] = usePlantScopedState(
    NO_CHOICE,
    plant?.id
  );
  const [nursery, setNursery] = useState('');
  const reset = useCallback(() => {
    resetChoice();
    setNursery('');
  }, [resetChoice]);

  const days = useMemo(() => ({ sowingDay, today }), [sowingDay, today]);
  const isBoughtSeedling = choice.origin === CROP_ORIGINS.boughtSeedling;
  const plantedDayError = isBoughtSeedling
    ? plantedDayMessage(choice.plantedAt, days, plant?.name ?? '')
    : undefined;
  const nurseryError = isBoughtSeedling ? nurseryMessage(nursery) : undefined;
  const seedlingError = plantedDayError ?? nurseryError;
  const stroke = useMemo(
    () => strokeOriginOf(choice, nursery, days, seedlingError),
    [choice, nursery, days, seedlingError]
  );

  const isFutureDay = sowingDay > today;
  const hasProposal =
    activeBed !== null || choice.origin !== null || isFutureDay;
  const value = hasProposal ? stroke.originFor(activeBed?.bedType) : null;

  return {
    stroke,
    blockReason: stroke.blockReasonFor(activeBed?.bedType),
    control: {
      value,
      onChange: (origin) => setChoice({ ...choice, origin }),
      hint: hasProposal ? undefined : t('cropDetails.origin.by_bed'),
      blockReason: undefined,
      optionBlocks: optionBlocksFor(activeBed?.bedType, days),
      notices: logNotices(value, choice.plantedAt),
      showsSeedling: isBoughtSeedling,
      plantedDay: {
        value: choice.plantedAt,
        isMixed: false,
        error: fieldError(plantedDayError),
        onChange: (plantedAt) => setChoice({ ...choice, plantedAt })
      },
      estimated: {
        isChecked: choice.isEstimated,
        isMixed: false,
        onChange: (isEstimated) => setChoice({ ...choice, isEstimated })
      },
      nursery: {
        value: nursery,
        isMixed: false,
        error: fieldError(nurseryError),
        onChange: setNursery
      }
    },
    reset
  };
}
