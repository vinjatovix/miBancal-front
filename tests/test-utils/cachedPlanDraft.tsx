import {
  QueryClientProvider,
  useQuery,
  type QueryClient
} from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { useCallback, useEffect, type ReactNode } from 'react';
import { vi } from 'vitest';

import { useLayoutInteraction } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import type { LayoutSaveResult } from '../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import {
  invalidateSavedLayout,
  refreshedDataReachesComponents
} from '../../src/pages/locations/LocationLayoutPage/hooks/layoutBedInvalidation';
import { useLayoutPlanCache } from '../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlanCache';
import { useLayoutPlantingDraft } from '../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingDraft';
import { useLayoutPlantingHistory } from '../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingHistory';
import { useLocationBedCrops } from '../../src/pages/locations/LocationLayoutPage/hooks/useLocationBedCrops';
import type { LocationLayoutWithMeta } from '../../src/services/locations.service';
import { AuthProvider } from '../../src/shared/auth/AuthContext';
import { layoutCatalogKeys } from '../../src/shared/reactQuery/layoutCatalogKeys';
import { locationKeys } from '../../src/shared/reactQuery/locationKeys';
import type { LayoutCrop } from '../../src/types/Location/LocationLayout';
import type { LayoutCreateInput } from '../../src/types/PlantInstance/plantPlacementTypes';
import { buildSelectState } from '../fixtures/layoutInteractionFixtures';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed,
  buildUnplacedBed
} from '../fixtures/locations/buildLocationLayout';
import { buildLayoutCreateInput } from '../fixtures/plantInstances/buildPlantInstance';
import { createTestQueryClient } from './createTestQueryClient';

export const PLAN_BEDS = { first: 'bed-1', second: 'bed-2' } as const;
export const OFF_PLAN_BEDS = { first: 'bed-3', second: 'bed-4' } as const;
export const SERVER_CROP_ID = 'server-crop';

const LOCATION_ID = 'loc-1';
export const PLANT_ID = 'plant-1';
const LAYOUT_KEY = locationKeys.layout(LOCATION_ID);

export type CropsOfPlan = Partial<
  Record<keyof typeof PLAN_BEDS, readonly LayoutCrop[]>
>;

export function planWithCrops({
  first = [buildLayoutCrop({ id: SERVER_CROP_ID, plantId: PLANT_ID })],
  second = []
}: CropsOfPlan = {}): LocationLayoutWithMeta {
  return {
    layout: buildLocationLayout({
      placedBeds: [
        buildPlacedBed({ id: PLAN_BEDS.first, crops: first }),
        buildPlacedBed({ id: PLAN_BEDS.second, crops: second })
      ],
      unplacedBeds: Object.values(OFF_PLAN_BEDS).map((id) =>
        buildUnplacedBed({ id })
      )
    }),
    etag: '"1"'
  };
}

export function planWithoutFirstBed(): LocationLayoutWithMeta {
  const { layout, etag } = planWithCrops();
  return {
    layout: {
      ...layout,
      placedBeds: layout.placedBeds.filter(({ id }) => id !== PLAN_BEDS.first),
      unplacedBeds: [
        ...layout.unplacedBeds,
        buildUnplacedBed({ id: PLAN_BEDS.first })
      ]
    },
    etag
  };
}

export function savedCrop(crop: Partial<LayoutCrop>): LayoutCrop {
  return buildLayoutCrop({ plantId: PLANT_ID, ...crop });
}

function wrapperFor(queryClient: QueryClient) {
  return ({ children }: { readonly children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

const NO_BEDS: readonly string[] = [];

interface CachedPlanOptions {
  readonly bedsPlacedInDraft?: readonly string[];
  readonly areCropsLoaded?: boolean;
  readonly areBedsShown?: boolean;
}

export function openCachedPlan(initialOptions: CachedPlanOptions = {}) {
  const queryClient = createTestQueryClient();
  const readPlan = vi.fn<() => Promise<LocationLayoutWithMeta>>();
  const openingPlan = planWithCrops();
  queryClient.setQueryData(LAYOUT_KEY, openingPlan);
  queryClient.setQueryData(layoutCatalogKeys.plant(PLANT_ID, 'public'), {
    id: PLANT_ID,
    identity: { name: { primary: 'Tomate' } },
    traits: {}
  });
  const shownIdsOf = ({
    effectiveCropsByBed
  }: ReturnType<typeof useLayoutPlantingDraft>) =>
    [...effectiveCropsByBed.values()].flat().map(({ id }) => id);
  let renders: (readonly string[])[] = [];
  const view = renderHook(
    ({
      bedsPlacedInDraft = NO_BEDS,
      areCropsLoaded = true,
      areBedsShown = true
    }: CachedPlanOptions) => {
      const { data = openingPlan } = useQuery({
        queryKey: LAYOUT_KEY,
        queryFn: readPlan,
        staleTime: Infinity
      });
      const { placedBeds } = data.layout;
      const shownBeds = [
        ...(areBedsShown ? placedBeds : []),
        ...bedsPlacedInDraft.map((id) => buildPlacedBed({ id }))
      ];
      const { cropsByBed, unplacedByBed, isLoading } = useLocationBedCrops(
        shownBeds,
        placedBeds
      );
      const interaction = useLayoutInteraction(buildSelectState());
      const invalidateBeds = useCallback(
        (bedIds: readonly string[]) =>
          invalidateSavedLayout(queryClient, '', bedIds),
        []
      );
      const draft = useLayoutPlantingDraft({
        cropsByBed,
        unplacedByBed,
        invalidateBeds,
        planCache: useLayoutPlanCache(LOCATION_ID),
        areCropsLoaded: areCropsLoaded && !isLoading,
        today: '2026-12-25',
        interaction
      });
      const history = useLayoutPlantingHistory(
        draft,
        draft.effectiveCropsByBed,
        draft.effectiveUnplacedByBed
      );
      useEffect(() => {
        renders.push(shownIdsOf(draft));
      });
      return { interaction, draft, history, isLoading };
    },
    { initialProps: initialOptions, wrapper: wrapperFor(queryClient) }
  );
  const current = () => view.result.current;
  return {
    ...view,
    queryClient,
    readPlan,
    phase: () => current().interaction.getState().saving,
    shownIds: () => shownIdsOf(current().draft),
    watchShownIds: () => {
      renders = [];
      return renders;
    },
    sow: (
      bedId: string,
      count = 1,
      details: Partial<LayoutCreateInput> = {}
    ): readonly string[] => {
      let ids: readonly string[] = [];
      act(() => {
        ids = current().history.addCrops(
          Array.from({ length: count }, (_, index) =>
            buildLayoutCreateInput({
              bedId,
              plantId: PLANT_ID,
              position: { x: 10 + index * 40, y: 10 },
              ...details
            })
          )
        );
      });
      return ids;
    },
    reload: () =>
      act(async () => {
        await queryClient.refetchQueries({ queryKey: LAYOUT_KEY });
        await refreshedDataReachesComponents();
      }),
    save: (): Promise<LayoutSaveResult> =>
      act(() => current().draft.save(current().history.clear))
  };
}

export type CachedPlan = ReturnType<typeof openCachedPlan>;
