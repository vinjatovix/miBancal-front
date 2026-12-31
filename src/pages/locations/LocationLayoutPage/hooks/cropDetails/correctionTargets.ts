import type { BoughtSeedling } from '../../../../../types/PlantInstance/PlantInstance';
import {
  correctionDatesOf,
  fieldsOf,
  onlyFields,
  type CorrectedField,
  type CorrectedValues
} from '../layoutPlantingDraftCorrections';
import type { CropToCorrect } from '../plantingHistoryRecords';
import { fieldsRefusedOnReceived } from '../seedlingAndLotCorrection';
import {
  fieldsChangedElsewhere,
  type CropsAtFirstTouch
} from './changedElsewhere';
import type { DetailedCrop } from './cropDetailsOf';
import { originChanges } from './originEdit';
import type { TouchedFields } from './touchedFields';

export interface CorrectionTarget {
  readonly crop: DetailedCrop;
  readonly changes: CorrectedValues;
  readonly lostFields: readonly CorrectedField[];
}

function lotChange(
  { details, saved }: DetailedCrop,
  seedling: BoughtSeedling | null | undefined,
  touchedLot: string | undefined
): Pick<CorrectedValues, 'seedLotId'> {
  if (seedling) return details.seedLotId ? { seedLotId: null } : {};
  if (touchedLot === undefined) return {};
  const isMarkedInDraft =
    seedling === undefined &&
    details.boughtSeedling !== null &&
    !saved?.boughtSeedling;
  return isMarkedInDraft ? {} : { seedLotId: touchedLot || null };
}

function dayWhenOriginWasChosen(
  { crop, saved }: DetailedCrop,
  { sownHere: crops = [] }: CropsAtFirstTouch
): string | undefined {
  const before = saved && crops.find((other) => other.crop.id === crop.id);
  return before?.details.sownAt;
}

function changesFor(
  crop: DetailedCrop,
  { sownAt, origin: edit, seedLotId, variety, notes }: TouchedFields,
  cropsAtFirstTouch: CropsAtFirstTouch,
  today: string
): CorrectedValues {
  const origin = originChanges(crop, {
    edit,
    sowingDay: sownAt ?? dayWhenOriginWasChosen(crop, cropsAtFirstTouch),
    today
  });
  return {
    ...(sownAt !== undefined && { sownAt }),
    ...origin,
    ...lotChange(crop, origin.boughtSeedling, seedLotId),
    ...(variety !== undefined && { variety: variety.trim() || null }),
    ...(notes !== undefined && { notes: notes.trim() ? notes : null })
  };
}

export function correctionTargets(
  crops: readonly DetailedCrop[],
  touched: TouchedFields,
  cropsAtFirstTouch: CropsAtFirstTouch,
  today: string
): readonly CorrectionTarget[] {
  return crops.map((crop) => {
    const changes = changesFor(crop, touched, cropsAtFirstTouch, today);
    const refused = fieldsRefusedOnReceived(crop.details, changes, today);
    const allowed = onlyFields(
      changes,
      fieldsOf(changes).filter((field) => !refused.includes(field))
    );
    const lostFields = [
      ...refused,
      ...fieldsChangedElsewhere(crop, allowed, cropsAtFirstTouch, today)
    ];
    const applicable = fieldsOf(changes).filter(
      (field) => changes[field] !== undefined && !lostFields.includes(field)
    );
    return { crop, changes: onlyFields(changes, applicable), lostFields };
  });
}

export function cropToCorrect({
  crop: { crop, details },
  changes
}: CorrectionTarget): CropToCorrect {
  const { sownAt, sownHere, boughtSeedling, seedLotId, variety, notes } =
    details;
  return {
    cropId: crop.id,
    cropName: crop.commonName,
    values: { sownAt, sownHere, boughtSeedling, seedLotId, variety, notes },
    changes,
    dates: correctionDatesOf(details),
    version: details.version,
    ...(crop.isNew && { previousStatus: crop.growthStatus })
  };
}
