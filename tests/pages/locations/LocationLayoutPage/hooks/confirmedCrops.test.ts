import { describe, expect, it } from 'vitest';

import {
  applyConfirmedCrops,
  type ConfirmedCrops
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/confirmedCrops';
import type { LocationLayoutWithMeta } from '../../../../../src/services/locations.service';
import { layoutCatalogKeys } from '../../../../../src/shared/reactQuery/layoutCatalogKeys';
import { locationKeys } from '../../../../../src/shared/reactQuery/locationKeys';
import type { NewCrop } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import type { PlantLayoutInfo } from '../../../../../src/types/Plants/PlantLayoutInfo';
import { resolveCrop } from '../../../../../src/components/beds/visualizer/utils/resolveCrop';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from '../../../../fixtures/locations/buildLocationLayout';
import {
  buildNewCrop,
  buildPlantInstance
} from '../../../../fixtures/plantInstances/buildPlantInstance';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

const LOCATION_ID = 'loc-1';
const LAYOUT_KEY = locationKeys.layout(LOCATION_ID);
const PLANT_SCOPE = 'public';
const BED_ID = 'bed-a';
const OTHER_BED_ID = 'bed-b';
const PLANT_ID = 'plant-basil';
const PLANT_KEY = layoutCatalogKeys.plant(PLANT_ID, PLANT_SCOPE);
const NOTHING_REMOVED: ReadonlySet<string> = new Set();

const PLAN: LocationLayoutWithMeta = {
  layout: buildLocationLayout({
    placedBeds: [
      buildPlacedBed({
        id: BED_ID,
        crops: ['first', 'second'].map((id) => buildLayoutCrop({ id }))
      }),
      buildPlacedBed({ id: OTHER_BED_ID })
    ]
  }),
  etag: '"7"'
};

const NEW_BASIL = buildNewCrop({
  id: 'new-basil',
  bedId: BED_ID,
  plantId: PLANT_ID,
  commonName: 'Albahaca',
  vitalRadius: 12
});

const SAVED_BASIL = buildPlantInstance({
  id: NEW_BASIL.id,
  bedId: BED_ID,
  plantId: PLANT_ID,
  position: { x: 40, y: 50 },
  version: 3,
  sownAt: '2026-06-01'
});

function renderPlan(plan: LocationLayoutWithMeta | null = PLAN) {
  const queryClient = createTestQueryClient();
  if (plan) queryClient.setQueryData(LAYOUT_KEY, plan);
  const apply = (
    confirmed: Partial<ConfirmedCrops>,
    created: readonly NewCrop[] = []
  ) =>
    applyConfirmedCrops(
      queryClient,
      { locationId: LOCATION_ID, plantScope: PLANT_SCOPE },
      { saved: [], removedIds: NOTHING_REMOVED, ...confirmed },
      created
    );
  const cached = () =>
    queryClient.getQueryData<LocationLayoutWithMeta>(LAYOUT_KEY);
  const cropsOf = (bedId: string) =>
    cached()?.layout.placedBeds.find(({ id }) => id === bedId)?.crops;
  return { queryClient, apply, cached, cropsOf };
}

describe('applyConfirmedCrops', () => {
  it('adds a new crop to its bed with its version and entry day', () => {
    const { apply, cropsOf } = renderPlan();

    apply({ saved: [SAVED_BASIL] }, [NEW_BASIL]);

    expect(cropsOf(BED_ID)).toHaveLength(3);
    expect(cropsOf(BED_ID)?.at(-1)).toMatchObject({
      id: NEW_BASIL.id,
      plantId: PLANT_ID,
      position: { x: 40, y: 50 },
      version: 3,
      enteredAt: '2026-06-01'
    });
  });

  it('replaces the position, status and version of an updated crop', () => {
    const { apply, cropsOf } = renderPlan();

    apply({
      saved: [
        buildPlantInstance({
          id: 'first',
          bedId: BED_ID,
          position: { x: 80, y: 20 },
          growthStatus: 'growing',
          version: 2
        })
      ]
    });

    expect(cropsOf(BED_ID)?.map(({ id }) => id)).toEqual(['first', 'second']);
    expect(cropsOf(BED_ID)?.[0]).toMatchObject({
      position: { x: 80, y: 20 },
      growthStatus: 'growing',
      version: 2
    });
  });

  it('takes out a removed crop, also when it was corrected first', () => {
    const { apply, cropsOf } = renderPlan();

    apply({
      saved: [buildPlantInstance({ id: 'first', bedId: BED_ID, version: 2 })],
      removedIds: new Set(['first'])
    });

    expect(cropsOf(BED_ID)?.map(({ id }) => id)).toEqual(['second']);
  });

  it('keeps the other beds and the version of the plan', () => {
    const { apply, cached } = renderPlan();

    apply({ saved: [SAVED_BASIL] }, [NEW_BASIL]);

    expect(cached()?.layout.placedBeds[1]).toBe(PLAN.layout.placedBeds[1]);
    expect(cached()?.etag).toBe(PLAN.etag);
  });

  it('creates no plan when there is none in the cache', () => {
    const { apply, cached } = renderPlan(null);

    apply({ saved: [SAVED_BASIL] }, [NEW_BASIL]);

    expect(cached()).toBeUndefined();
  });

  it('keeps the name and the radius of a plant that is new in the garden', () => {
    const { apply, queryClient, cropsOf } = renderPlan();

    apply({ saved: [SAVED_BASIL] }, [NEW_BASIL]);

    const [saved] = (cropsOf(BED_ID) ?? []).slice(-1);
    const plant = queryClient.getQueryData<PlantLayoutInfo>(PLANT_KEY);
    expect(resolveCrop({ ...saved, bedId: BED_ID }, plant)).toMatchObject({
      commonName: 'Albahaca',
      vitalRadius: 12
    });
    expect(queryClient.getQueryState(PLANT_KEY)?.dataUpdatedAt).toBe(0);
  });

  it('leaves a known plant as it was', () => {
    const { apply, queryClient } = renderPlan();
    const known: PlantLayoutInfo = {
      id: PLANT_ID,
      identity: { name: { primary: 'Albahaca genovesa' } },
      traits: {}
    };
    queryClient.setQueryData(PLANT_KEY, known);

    apply({ saved: [SAVED_BASIL] }, [NEW_BASIL]);

    expect(queryClient.getQueryData(PLANT_KEY)).toBe(known);
  });
});
