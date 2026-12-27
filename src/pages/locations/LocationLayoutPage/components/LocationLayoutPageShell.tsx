import type { JSX, ReactNode, RefObject } from 'react';

import { ToastContainer } from '../../../../shared/components/Toast/ToastContainer';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import type { WeatherCoordinates } from '../../../../types/Weather/Weather';
import { LOCATION_VIEW_TABS } from '../hooks/locationTabNavigation';
import { useSharedLocationId } from '../hooks/sharedLocation';
import type { useWeatherViewState } from '../hooks/useWeatherViewState';
import LocationLayoutHeader from './LocationLayoutHeader';
import LocationOutlookTabPanel from './LocationOutlookTabPanel';
import LocationViewTabs from './LocationViewTabs';
import LocationWeatherTabPanel from './LocationWeatherTabPanel';

interface LocationLayoutPageShellProps {
  readonly pageRef: RefObject<HTMLElement | null>;
  readonly isFullscreen: boolean;
  readonly locationId: string;
  readonly layout: LocationLayoutResponse;
  readonly coordinates: WeatherCoordinates | null;
  readonly weatherView: ReturnType<typeof useWeatherViewState>;
  readonly dialogs: ReactNode;
  readonly children: ReactNode;
}

export default function LocationLayoutPageShell({
  pageRef,
  isFullscreen,
  locationId,
  layout,
  coordinates,
  weatherView,
  dialogs,
  children
}: LocationLayoutPageShellProps): JSX.Element {
  const isShared = useSharedLocationId() !== undefined;

  return (
    <main
      ref={pageRef}
      className={
        isFullscreen
          ? 'location-layout-page location-layout-page--fullscreen'
          : 'location-layout-page'
      }
    >
      {isFullscreen && <ToastContainer visualOnly />}

      <LocationLayoutHeader locationName={layout.location.name} />

      <LocationViewTabs
        activeTab={weatherView.activeTab}
        onChange={weatherView.setActiveTab}
      />

      <div
        id="location-view-panel-plano"
        role="tabpanel"
        aria-labelledby="location-view-tab-plano"
        hidden={weatherView.activeTab !== LOCATION_VIEW_TABS.plan}
        className="location-layout-page__view-panel"
      >
        {children}
      </div>

      <LocationWeatherTabPanel
        locationId={locationId}
        coordinates={coordinates}
        viewState={weatherView}
      />

      {!isShared && (
        <LocationOutlookTabPanel
          locationId={locationId}
          active={weatherView.activeTab === LOCATION_VIEW_TABS.outlook}
          layout={layout}
        />
      )}

      {dialogs}
    </main>
  );
}
