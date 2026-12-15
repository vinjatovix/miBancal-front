import type { JSX } from 'react';

import type { WeatherCoordinates } from '../../../../types/Weather/Weather';
import type { useWeatherViewState } from '../hooks/useWeatherViewState';
import WeatherPanel from './weather/WeatherPanel';

export interface LocationWeatherTabPanelProps {
  readonly locationId: string;
  readonly coordinates: WeatherCoordinates | null;
  readonly viewState: ReturnType<typeof useWeatherViewState>;
}

export default function LocationWeatherTabPanel({
  locationId,
  coordinates,
  viewState
}: LocationWeatherTabPanelProps): JSX.Element {
  const isActive = viewState.activeTab === 'clima';

  return (
    <div
      id="location-view-panel-clima"
      role="tabpanel"
      aria-labelledby="location-view-tab-clima"
      hidden={!isActive}
      className="location-layout-page__view-panel location-layout-page__view-panel--weather"
    >
      <WeatherPanel
        coordinates={coordinates}
        active={isActive}
        viewState={viewState}
        locationId={locationId}
      />
    </div>
  );
}
