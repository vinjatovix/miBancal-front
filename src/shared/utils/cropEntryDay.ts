import type { UnplacedCrop } from '../../types/PlantInstance/plantPlacementTypes';

export function latestEntry(crops: readonly UnplacedCrop[]): string | null {
  return crops.reduce<string | null>((latest, { enteredAt }) => {
    if (enteredAt === undefined) return latest;
    return latest === null || enteredAt > latest ? enteredAt : latest;
  }, null);
}

export function entersAfter(crop: UnplacedCrop, today: string): boolean {
  return !crop.isNew && crop.enteredAt !== undefined && crop.enteredAt > today;
}
