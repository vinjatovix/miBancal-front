import {
  fieldsOf,
  type CorrectedField,
  type CorrectedValues
} from '../layoutPlantingDraftCorrections';
import type { DetailedCrop } from './cropDetailsOf';

export type CropsAtFirstTouch = Partial<
  Record<CorrectedField, readonly DetailedCrop[]>
>;

export function fieldsChangedElsewhere(
  { crop, saved }: DetailedCrop,
  changes: CorrectedValues,
  cropsAtFirstTouch: CropsAtFirstTouch
): readonly CorrectedField[] {
  if (!saved) return [];
  return fieldsOf(changes).filter((field) => {
    const initial = cropsAtFirstTouch[field]?.find(
      (other) => other.crop.id === crop.id
    );
    const knownValues = [
      changes[field],
      initial?.saved?.[field],
      initial?.details[field]
    ];
    return !knownValues.includes(saved[field]);
  });
}
