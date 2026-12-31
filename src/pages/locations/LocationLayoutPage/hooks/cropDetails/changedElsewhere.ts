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

const FIELD_THAT_ALSO_CHANGES: Partial<Record<CorrectedField, CorrectedField>> =
  {
    seedLotId: 'boughtSeedling',
    sownHere: 'sownAt'
  };

function cropsBeforeEditing(
  field: CorrectedField,
  cropsAtFirstTouch: CropsAtFirstTouch
): readonly DetailedCrop[] | undefined {
  const related = FIELD_THAT_ALSO_CHANGES[field];
  return cropsAtFirstTouch[field] ?? (related && cropsAtFirstTouch[related]);
}

export function fieldsChangedElsewhere(
  { crop, details, saved }: DetailedCrop,
  changes: CorrectedValues,
  cropsAtFirstTouch: CropsAtFirstTouch,
  today: string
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
  return withLinkedLosses(changed, changes, details, today);
}
