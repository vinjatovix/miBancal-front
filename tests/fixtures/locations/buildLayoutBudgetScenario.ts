import { relationAppliesToPlant } from '../../../src/components/beds/associations/utils/botanicalScopeMatching';
import type { FamilySummary } from '../../../src/types/FamilySummary';
import type {
  LocationLayoutResponse,
  PlacedBedSummary
} from '../../../src/types/Location/LocationLayout';
import type { PlantInstanceResponse } from '../../../src/types/PlantInstance/PlantInstance';
import type { PlantRelation } from '../../../src/types/Plants/PlantRelation';
import { buildBatchPlantRelation } from '../plantRelations/buildPlantRelation';
import {
  buildPlantLayoutInfo,
  buildPlantLayoutListResponse,
  type PlantLayoutFieldset
} from '../plants/buildPlantLayoutInfo';
import { buildPlantInstance } from '../plantInstances/buildPlantInstance';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildLocationLayoutSummary
} from './buildLocationLayout';

export const BUDGET_LOCATION_ID = 'loc-budget-a';
export const SECOND_BUDGET_LOCATION_ID = 'loc-budget-b';

const BED_WIDTH_CM = 100;
const BED_HEIGHT_CM = 200;
const CROP_SLOTS: readonly { readonly x: number; readonly y: number }[] = [
  { x: 25, y: 25 },
  { x: 75, y: 25 },
  { x: 25, y: 75 },
  { x: 75, y: 75 },
  { x: 25, y: 125 },
  { x: 75, y: 125 },
  { x: 25, y: 175 },
  { x: 75, y: 175 }
];
const GENERA = [
  'Solanum',
  'Ocimum',
  'Allium',
  'Daucus',
  'Lactuca',
  'Phaseolus'
];
const FAMILIES: readonly FamilySummary[] = [
  { id: 'fam-solanaceae', name: 'Solanáceas', slug: 'solanaceas' },
  { id: 'fam-lamiaceae', name: 'Lamiáceas', slug: 'lamiaceas' },
  { id: 'fam-amaryllidaceae', name: 'Amarilidáceas', slug: 'amarilidaceas' },
  { id: 'fam-fabaceae', name: 'Fabáceas', slug: 'fabaceas' }
];

export interface BudgetLocation {
  readonly layout: LocationLayoutResponse;
  readonly plantIds: readonly string[];
  readonly crops: readonly PlantInstanceResponse[];
}

export interface LayoutBudgetScenario {
  readonly first: BudgetLocation;
  readonly second: BudgetLocation;
  readonly plants: ReadonlyMap<string, PlantLayoutFieldset>;
  readonly relations: readonly PlantRelation[];
  readonly respond: (url: string) => BudgetResponse;
}

export interface BudgetResponse {
  readonly ok: boolean;
  readonly status: number;
  readonly body: unknown;
  readonly headers?: HeadersInit;
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

export function budgetPlantId(index: number): string {
  return `plant-${twoDigits(index)}`;
}

function buildPlants(count: number): Map<string, PlantLayoutFieldset> {
  const plants = new Map<string, PlantLayoutFieldset>();
  for (let index = 1; index <= count; index += 1) {
    const id = budgetPlantId(index);
    plants.set(
      id,
      buildPlantLayoutInfo({
        id,
        primaryName: `Planta ${twoDigits(index)}`,
        genus: GENERA[index % GENERA.length],
        family: FAMILIES[index % FAMILIES.length],
        spacingMin: 30
      })
    );
  }
  return plants;
}

function buildBeds(prefix: string, count: number): PlacedBedSummary[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${prefix}-${twoDigits(index + 1)}`,
    name: `Bancal ${twoDigits(index + 1)}`,
    width: BED_WIDTH_CM,
    height: BED_HEIGHT_CM,
    shape: { kind: 'rectangle' },
    position: {
      x: 50 + (index % 5) * 250,
      y: 50 + Math.floor(index / 5) * 400
    },
    rotation: 0,
    netOrientation: 0,
    crops: []
  }));
}

function withLayoutCrops(
  beds: readonly PlacedBedSummary[],
  crops: readonly PlantInstanceResponse[]
): PlacedBedSummary[] {
  return beds.map((bed) => ({
    ...bed,
    crops: crops
      .filter((crop) => crop.bedId === bed.id)
      .map(({ id, plantId, position, growthStatus, version }) =>
        buildLayoutCrop({ id, plantId, position, growthStatus, version })
      )
  }));
}

function buildCrops(
  beds: readonly PlacedBedSummary[],
  plantIds: readonly string[]
): PlantInstanceResponse[] {
  return beds.flatMap((bed, bedIndex) =>
    CROP_SLOTS.map((slot, slotIndex) => {
      const order = bedIndex * CROP_SLOTS.length + slotIndex;
      return buildPlantInstance({
        id: `crop-${bed.id}-${slotIndex}`,
        bedId: bed.id,
        plantId: plantIds[order % plantIds.length],
        position: slot
      });
    })
  );
}

function buildLocation(
  id: string,
  bedPrefix: string,
  bedCount: number,
  plantIds: readonly string[]
): BudgetLocation {
  const beds = buildBeds(bedPrefix, bedCount);
  const crops = buildCrops(beds, plantIds);
  return {
    layout: buildLocationLayout({
      location: buildLocationLayoutSummary({ id, width: 1300, height: 900 }),
      placedBeds: withLayoutCrops(beds, crops),
      unplacedBeds: []
    }),
    plantIds,
    crops
  };
}

function relation(
  index: number,
  source: PlantRelation['source'],
  target: PlantRelation['target'],
  type: PlantRelation['type']
): PlantRelation {
  return buildBatchPlantRelation({
    id: `rel-${twoDigits(index)}`,
    source,
    target,
    sourcePlantId: source.scope === 'plant' ? source.value : undefined,
    targetPlantId: target.scope === 'plant' ? target.value : undefined,
    type,
    mechanism: 'pest_repellent',
    proximity: { minDistanceCm: 0, maxDistanceCm: 80 }
  });
}

function buildRelations(): PlantRelation[] {
  const plantPairs = Array.from({ length: 12 }, (_, offset) =>
    relation(
      offset + 1,
      { scope: 'plant', value: budgetPlantId(offset * 2 + 1) },
      { scope: 'plant', value: budgetPlantId(offset * 2 + 2) },
      offset % 3 === 0 ? 'detrimental' : 'beneficial'
    )
  );
  return [
    ...plantPairs,
    relation(
      13,
      { scope: 'genus', value: 'Solanum' },
      { scope: 'genus', value: 'Ocimum' },
      'beneficial'
    ),
    relation(
      14,
      { scope: 'genus', value: 'Allium' },
      { scope: 'genus', value: 'Phaseolus' },
      'detrimental'
    ),
    relation(
      15,
      { scope: 'genus', value: 'Daucus' },
      { scope: 'plant', value: budgetPlantId(27) },
      'beneficial'
    ),
    relation(
      16,
      { scope: 'family', value: 'fam-fabaceae' },
      { scope: 'family', value: 'fam-lamiaceae' },
      'beneficial'
    ),
    relation(
      17,
      { scope: 'family', value: 'fam-solanaceae' },
      { scope: 'genus', value: 'Lactuca' },
      'detrimental'
    ),
    relation(
      18,
      { scope: 'plant', value: budgetPlantId(5) },
      { scope: 'all' },
      'detrimental'
    ),
    relation(
      19,
      { scope: 'plant', value: budgetPlantId(29) },
      { scope: 'all' },
      'beneficial'
    ),
    relation(
      20,
      { scope: 'plant', value: 'plant-outside' },
      { scope: 'plant', value: 'plant-elsewhere' },
      'beneficial'
    )
  ];
}

function paginated<T>(data: readonly T[]) {
  return {
    data,
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: data.length }
  };
}

function requestedIds(url: string, filter: string): readonly string[] {
  const query = new URLSearchParams(url.split('?')[1] ?? '');
  return (query.get(filter) ?? '').split(',').filter((id) => id !== '');
}

function ok(body: unknown, headers?: HeadersInit): BudgetResponse {
  return { ok: true, status: 200, body, headers };
}

export function buildLayoutBudgetScenario(): LayoutBudgetScenario {
  const plants = buildPlants(30);
  const firstPlantIds = Array.from({ length: 25 }, (_, index) =>
    budgetPlantId(index + 1)
  );
  const secondPlantIds = [
    ...firstPlantIds.slice(0, 20),
    ...Array.from({ length: 5 }, (_, index) => budgetPlantId(index + 26))
  ];
  const first = buildLocation(BUDGET_LOCATION_ID, 'bed-a', 10, firstPlantIds);
  const second = buildLocation(
    SECOND_BUDGET_LOCATION_ID,
    'bed-b',
    5,
    secondPlantIds
  );
  const relations = buildRelations();
  const crops = [...first.crops, ...second.crops];
  const layouts = new Map([
    [BUDGET_LOCATION_ID, first.layout],
    [SECOND_BUDGET_LOCATION_ID, second.layout]
  ]);

  const subjectOf = (plantId: string) => {
    const plant = plants.get(plantId);
    const family = plant?.identity.family;
    return {
      plantId,
      genus: plant?.identity.genus,
      familyId: typeof family === 'string' ? family : family?.id
    };
  };

  const respond = (url: string): BudgetResponse => {
    const path = new URL(url, 'http://test.local').pathname;
    const locationMatch = /\/api\/v1\/locations\/([^/]+)(\/layout)?$/.exec(
      path
    );
    if (locationMatch) {
      const layout = layouts.get(locationMatch[1]);
      if (!layout)
        return { ok: false, status: 404, body: { message: 'Not found' } };
      return ok(locationMatch[2] ? layout : layout.location, { ETag: '"1"' });
    }
    if (path.endsWith('/api/v1/plant-instances')) {
      const bedIds = new Set(requestedIds(url, 'filter[bedId][in]'));
      return ok(paginated(crops.filter((crop) => bedIds.has(crop.bedId))));
    }
    if (path.endsWith('/api/v1/plants')) {
      const ids = requestedIds(url, 'filter[id][in]');
      return ok(
        buildPlantLayoutListResponse(ids.flatMap((id) => plants.get(id) ?? []))
      );
    }
    if (path.endsWith('/api/v1/plant-relations')) {
      const subjects = requestedIds(url, 'filter[appliesToPlantId][in]').map(
        subjectOf
      );
      return ok(
        paginated(
          relations.filter((item) =>
            subjects.some((subject) => relationAppliesToPlant(item, subject))
          )
        )
      );
    }
    return ok(paginated([]));
  };

  return { first, second, plants, relations, respond };
}
