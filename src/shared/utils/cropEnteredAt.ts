import type { PlantInstanceResponse } from '../../types/PlantInstance/PlantInstance';

export function cropEnteredAt(
  instance: Pick<
    PlantInstanceResponse,
    'transplantedAt' | 'boughtSeedling' | 'sownAt'
  >
): string {
  return (
    instance.transplantedAt ??
    instance.boughtSeedling?.plantedAt ??
    instance.sownAt
  );
}
