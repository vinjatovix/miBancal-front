import {
  fieldsOf,
  isSameValue,
  type CorrectedField,
  type CorrectedValues
} from '../layoutPlantingDraftCorrections';
import { withLinkedLosses } from '../seedlingAndLotCorrection';
import type { DetailedCrop } from './cropDetailsOf';

export type CropsAtFirstTouch = Partial<
  Record<CorrectedField, readonly DetailedCrop[]>
>;

function cropsBeforeEditing(
  field: CorrectedField,
  cropsAtFirstTouch: CropsAtFirstTouch
): readonly DetailedCrop[] | undefined {
  const crops = cropsAtFirstTouch[field];
  return field === 'seedLotId'
    ? (crops ?? cropsAtFirstTouch.boughtSeedling)
    : crops;
}

export function fieldsChangedElsewhere(
  { crop, details, saved }: DetailedCrop,
  changes: CorrectedValues,
  cropsAtFirstTouch: CropsAtFirstTouch
): readonly CorrectedField[] {
  if (!saved) return [];
  const changed = fieldsOf(changes).filter((field) => {
    const initial = cropsBeforeEditing(field, cropsAtFirstTouch)?.find(
      (other) => other.crop.id === crop.id
    );
    const knownValues = [
      changes[field],
      initial?.saved?.[field],
      initial?.details[field]
    ];
    return !knownValues.some((value) => isSameValue(value, saved[field]));
  });
  return withLinkedLosses(changed, changes, details);
}
