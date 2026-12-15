import type { LayoutDataStatusProps } from '../../../../components/beds/layout/LayoutDataStatus';
import type { LayoutCatalogStatus } from './layoutCatalogQueries';
import type { LocationBedCropsResult } from './useLocationBedCrops';

export function buildLayoutDataStatusProps(
  bedCrops: LocationBedCropsResult,
  associations: LayoutCatalogStatus
): LayoutDataStatusProps {
  return {
    isLoading: bedCrops.isLoading || associations.isLoading,
    crops: { error: bedCrops.cropsError, retry: bedCrops.retryCrops },
    plants: { error: bedCrops.plantsError, retry: bedCrops.retryPlants },
    associations
  };
}
