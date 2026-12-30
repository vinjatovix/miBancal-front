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
import { editedSeedling } from './seedlingEdit';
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

function changesFor(
  crop: DetailedCrop,
  { sownAt, boughtSeedling: edit, seedLotId, variety, notes }: TouchedFields
): CorrectedValues {
  const boughtSeedling =
    edit && editedSeedling(crop.details.boughtSeedling, edit);
  return {
    ...(sownAt !== undefined && { sownAt }),
    ...(edit && { boughtSeedling }),
    ...lotChange(crop, boughtSeedling, seedLotId),
    ...(variety !== undefined && { variety: variety.trim() || null }),
    ...(notes !== undefined && { notes: notes.trim() ? notes : null })
  };
}

export function correctionTargets(
  crops: readonly DetailedCrop[],
  touched: TouchedFields,
  cropsAtFirstTouch: CropsAtFirstTouch
): readonly CorrectionTarget[] {
  return crops.map((crop) => {
    const changes = changesFor(crop, touched);
    const refused = fieldsRefusedOnReceived(crop.details, changes);
    const allowed = onlyFields(
      changes,
      fieldsOf(changes).filter((field) => !refused.includes(field))
    );
    const lostFields = [
      ...refused,
      ...fieldsChangedElsewhere(crop, allowed, cropsAtFirstTouch)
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
  const { sownAt, boughtSeedling, seedLotId, variety, notes } = details;
  return {
    cropId: crop.id,
    cropName: crop.commonName,
    values: { sownAt, boughtSeedling, seedLotId, variety, notes },
    changes,
    dates: correctionDatesOf(details),
    version: details.version
  };
}
