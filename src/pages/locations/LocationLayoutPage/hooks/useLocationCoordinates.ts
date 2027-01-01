import { useLocationForEdit } from '../../../settings/locations/hooks/useLocationForEdit';
import { isSharedWithMe } from '../../../../shared/utils/locationAccess';
import type { WeatherCoordinates } from '../../../../types/Weather/Weather';

export interface UseLocationCoordinatesReturn {
  readonly coordinates: WeatherCoordinates | null;
  readonly isShared: boolean;
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export function useLocationCoordinates(
  id: string
): UseLocationCoordinatesReturn {
  const { location, isLoading, isFetchedAfterMount, isError } =
    useLocationForEdit(id || null);

  const latitude = location?.latitude;
  const longitude = location?.longitude;
  const coordinates =
    typeof latitude === 'number' && typeof longitude === 'number'
      ? { latitude, longitude }
      : null;

  const isShared = location !== undefined && isSharedWithMe(location);

  return {
    coordinates,
    isShared,
    isLoading: isLoading && !isFetchedAfterMount,
    isError
  };
}
