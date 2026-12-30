import type { PlantInstanceResponse } from '../../types/PlantInstance/PlantInstance';

export function cropEnteredAt(
  instance: Pick<
    PlantInstanceResponse,
    'transplantedAt' | 'arrival' | 'boughtSeedling' | 'sownAt'
  >
): string {
  return (
    instance.transplantedAt ??
    instance.arrival?.arrivedAt ??
    instance.boughtSeedling?.plantedAt ??
    instance.sownAt
  );
}
