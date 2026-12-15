import { useMemo, type JSX } from 'react';

import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import { useAnomalyOutlook } from '../hooks/useAnomalyOutlook';
import { useLayoutPlantCatalog } from '../hooks/useLayoutPlantCatalog';
import { useLocationBedsLookup } from '../hooks/useLocationBedsLookup';
import AnomalyOutlookPanel from './outlook/AnomalyOutlookPanel';
import {
  collectOutlookPlantIds,
  toPlantLookup
} from './outlook/outlookScopeView';

export interface LocationOutlookTabPanelProps {
  readonly locationId: string;
  readonly active: boolean;
  readonly layout: LocationLayoutResponse;
}

export default function LocationOutlookTabPanel({
  locationId,
  active,
  layout
}: LocationOutlookTabPanelProps): JSX.Element {
  const query = useAnomalyOutlook(locationId, active);
  const layoutBeds = useMemo(
    () => [...layout.placedBeds, ...layout.unplacedBeds],
    [layout]
  );
  const { beds } = useLocationBedsLookup(locationId, layoutBeds, active);
  const plantIds = useMemo(
    () => collectOutlookPlantIds(query.data),
    [query.data]
  );
  const catalog = useLayoutPlantCatalog(plantIds);
  const plantsById = useMemo(
    () => toPlantLookup(catalog.plantsById),
    [catalog.plantsById]
  );

  return (
    <div
      id="location-view-panel-plagas"
      role="tabpanel"
      aria-labelledby="location-view-tab-plagas"
      hidden={!active}
      className="location-layout-page__view-panel location-layout-page__view-panel--outlook"
    >
      <AnomalyOutlookPanel
        query={query}
        beds={beds}
        plantsById={plantsById}
        layoutBeds={layoutBeds}
      />
    </div>
  );
}
