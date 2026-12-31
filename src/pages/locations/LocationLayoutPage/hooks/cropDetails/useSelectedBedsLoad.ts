import { useQueries } from '@tanstack/react-query';

import type { CropPlacementItem } from '../../../../../types/PlantInstance/plantPlacementTypes';
import { bedCropsQuery } from './cropDetailsLoader';

function ignoreResults(): null {
  return null;
}

export function useSelectedBedsLoad(
  userId: string,
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
  selection: ReadonlySet<string>
): void {
  const selectedBeds = [...cropsByBed].filter(([, crops]) =>
    crops.some(({ id }) => selection.has(id))
  );
  useQueries({
    queries: selectedBeds.map(([bedId]) => bedCropsQuery(userId, bedId)),
    combine: ignoreResults
  });
}
