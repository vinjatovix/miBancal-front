import { useLocationForEdit } from '../../../settings/locations/hooks/useLocationForEdit';
import type { WeatherCoordinates } from '../../../../types/Weather/Weather';

export interface UseLocationCoordinatesReturn {
  readonly coordinates: WeatherCoordinates | null;
  readonly isLoading: boolean;
  readonly isError: boolean;
}

export function useLocationCoordinates(
  id: string
): UseLocationCoordinatesReturn {
  const { location, isLoading, isError } = useLocationForEdit(id || null);

  const latitude = location?.latitude;
  const longitude = location?.longitude;
  const coordinates =
    typeof latitude === 'number' && typeof longitude === 'number'
      ? { latitude, longitude }
      : null;

  return { coordinates, isLoading, isError };
}
