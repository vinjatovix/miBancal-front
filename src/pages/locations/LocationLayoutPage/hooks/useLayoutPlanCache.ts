import { useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { usePlantRoleScope } from '../../../../shared/reactQuery/usePlantRoleScope';
import type { LocationLayoutWithMeta } from '../../../../services/locations.service';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import type { LayoutCrop } from '../../../../types/Location/LocationLayout';
import type { NewCrop } from '../../../../types/PlantInstance/plantPlacementTypes';
import { applyConfirmedCrops, type ConfirmedCrops } from './confirmedCrops';
import {
  LAYOUT_RELOADS,
  waitForLayoutReload,
  type LayoutReload
} from './layoutReload';

export interface PlanBedCrops {
  readonly placed: ReadonlyMap<string, readonly LayoutCrop[]>;
  readonly unplacedBedIds: ReadonlySet<string>;
}

export interface LayoutPlanCache {
  readonly bedCrops: () => PlanBedCrops | null;
  readonly storeConfirmed: (
    confirmed: ConfirmedCrops,
    created: readonly NewCrop[]
  ) => void;
  readonly waitForReload: (
    startReload: () => Promise<unknown>
  ) => Promise<LayoutReload>;
}

export const WITHOUT_PLAN_CACHE: LayoutPlanCache = {
  bedCrops: () => null,
  storeConfirmed: () => undefined,
  waitForReload: (startReload) =>
    startReload().then(
      () => LAYOUT_RELOADS.refreshed,
      () => LAYOUT_RELOADS.missing
    )
};

export function useLayoutPlanCache(locationId: string): LayoutPlanCache {
  const queryClient = useQueryClient();
  const plantScope = usePlantRoleScope();

  return useMemo(
    () => ({
      bedCrops: () => {
        const plan = queryClient.getQueryData<LocationLayoutWithMeta>(
          locationKeys.layout(locationId)
        );
        if (!plan) return null;
        const { placedBeds, unplacedBeds } = plan.layout;
        return {
          placed: new Map(placedBeds.map(({ id, crops }) => [id, crops])),
          unplacedBedIds: new Set(unplacedBeds.map(({ id }) => id))
        };
      },
      storeConfirmed: (confirmed, created) =>
        applyConfirmedCrops(
          queryClient,
          { locationId, plantScope },
          confirmed,
          created
        ),
      waitForReload: (startReload) =>
        waitForLayoutReload(queryClient, locationId, startReload)
    }),
    [queryClient, locationId, plantScope]
  );
}
