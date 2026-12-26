import { SEEDBED_TYPE } from '../../../src/types/Bed/Bed';
import type {
  LayoutCrop,
  LocationLayoutResponse,
  PlacedBedSummary
} from '../../../src/types/Location/LocationLayout';
import { omitKeys } from '../omitKeys';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from './buildLocationLayout';

export const GARDEN_IDS = {
  ground: '22222222-2222-4222-8222-222222222221',
  seedbed: '22222222-2222-4222-8222-222222222222',
  pepper: '44444444-4444-4444-8444-444444444441',
  tomato: '44444444-4444-4444-8444-444444444442',
  basil: '44444444-4444-4444-8444-444444444443',
  hole: '66666666-6666-4666-8666-666666666661'
} as const;

export const PEPPER = buildLayoutCrop({
  id: GARDEN_IDS.pepper,
  plantId: 'plant-3',
  position: { x: 50, y: 50 },
  version: 1
});

export const TOMATO = buildLayoutCrop({
  id: GARDEN_IDS.tomato,
  plantId: 'plant-1',
  position: { x: 50, y: 150 },
  version: 1
});

export const UNPLACED_BASIL = omitKeys(
  buildLayoutCrop({ id: GARDEN_IDS.basil, plantId: 'plant-2', version: 1 }),
  ['position']
);

export const HOLE_SEEDS: readonly LayoutCrop[] = [49.9, 50.1].map((x, index) =>
  buildLayoutCrop({
    id: `44444444-4444-4444-8444-44444444445${index}`,
    plantId: 'plant-2',
    position: { x, y: 50 },
    holeId: GARDEN_IDS.hole,
    version: 1
  })
);

export function buildGroundBed(
  crops: readonly LayoutCrop[] = [PEPPER, TOMATO, UNPLACED_BASIL]
): PlacedBedSummary {
  return buildPlacedBed({
    id: GARDEN_IDS.ground,
    name: 'Suelo',
    position: { x: 0, y: 0 },
    rotation: 0,
    crops
  });
}

export function buildSeedbed(
  crops: readonly LayoutCrop[] = HOLE_SEEDS
): PlacedBedSummary {
  return buildPlacedBed({
    id: GARDEN_IDS.seedbed,
    name: 'Semillero',
    bedType: SEEDBED_TYPE,
    width: 100,
    height: 100,
    position: { x: 200, y: 0 },
    rotation: 0,
    crops
  });
}

export function buildInteractionGarden(
  overrides: Partial<LocationLayoutResponse> = {}
): LocationLayoutResponse {
  return buildLocationLayout({
    placedBeds: [buildGroundBed(), buildSeedbed()],
    unplacedBeds: [],
    ...overrides
  });
}
