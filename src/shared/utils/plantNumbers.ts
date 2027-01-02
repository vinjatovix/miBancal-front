import type { UnplacedCrop } from '../../types/PlantInstance/plantPlacementTypes';

export type PlantNumbers = ReadonlyMap<string, number>;

export type NumberedCrop = Pick<UnplacedCrop, 'plantId' | 'enteredAt'>;

const ENTERS_LAST = '\uffff';

function firstEntryByPlant(
  crops: readonly NumberedCrop[]
): ReadonlyMap<string, string> {
  const entries = new Map<string, string>();
  for (const { plantId, enteredAt = ENTERS_LAST } of crops) {
    const earliest = entries.get(plantId);
    if (earliest === undefined || enteredAt < earliest) {
      entries.set(plantId, enteredAt);
    }
  }
  return entries;
}

function compareText(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export function extendPlantNumbers(
  numbers: PlantNumbers,
  crops: readonly NumberedCrop[]
): PlantNumbers {
  const entries = firstEntryByPlant(
    crops.filter(({ plantId }) => !numbers.has(plantId))
  );
  if (entries.size === 0) return numbers;
  const newPlantIds = [...entries]
    .sort(
      ([leftId, leftDay], [rightId, rightDay]) =>
        compareText(leftDay, rightDay) || compareText(leftId, rightId)
    )
    .map(([plantId]) => plantId);
  const lastNumber = Math.max(0, ...numbers.values());
  return new Map([
    ...numbers,
    ...newPlantIds.map(
      (plantId, index) => [plantId, lastNumber + index + 1] as const
    )
  ]);
}
