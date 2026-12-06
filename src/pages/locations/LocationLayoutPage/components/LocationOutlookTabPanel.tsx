import type { JSX } from 'react';

import { useAnomalyOutlook } from '../hooks/useAnomalyOutlook';
import AnomalyOutlookPanel from './outlook/AnomalyOutlookPanel';

export interface LocationOutlookTabPanelProps {
  readonly locationId: string;
  readonly active: boolean;
}

export default function LocationOutlookTabPanel({
  locationId,
  active
}: LocationOutlookTabPanelProps): JSX.Element {
  const query = useAnomalyOutlook(locationId, active);

  return (
    <div
      id="location-view-panel-plagas"
      role="tabpanel"
      aria-labelledby="location-view-tab-plagas"
      hidden={!active}
      className="location-layout-page__view-panel location-layout-page__view-panel--outlook"
    >
      <AnomalyOutlookPanel query={query} />
    </div>
  );
}
