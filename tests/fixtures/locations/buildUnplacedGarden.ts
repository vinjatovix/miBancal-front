import type {
  LayoutCrop,
  LocationLayoutResponse,
  PlacedBedSummary
} from '../../../src/types/Location/LocationLayout';
import { omitKeys } from '../omitKeys';
import { buildSeedbed, GARDEN_IDS, PEPPER } from './buildInteractionGarden';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from './buildLocationLayout';

const SECOND_BED_ID = '22222222-2222-4222-8222-222222222223';

const BASIL_PLANT = 'plant-2';
const TOMATO_PLANT = 'plant-1';

function unplaced(plantId: string, suffix: number): LayoutCrop {
  return omitKeys(
    buildLayoutCrop({
      id: `44444444-4444-4444-8444-4444444445${suffix}`,
      plantId,
      version: 1
    }),
    ['position']
  );
}

export const GROUND_UNPLACED: readonly LayoutCrop[] = [
  unplaced(BASIL_PLANT, 11),
  unplaced(BASIL_PLANT, 12),
  unplaced(BASIL_PLANT, 13),
  unplaced(TOMATO_PLANT, 14),
  unplaced(TOMATO_PLANT, 15),
  unplaced(TOMATO_PLANT, 16)
];

export const PLACED_PEPPER: LayoutCrop = {
  ...PEPPER,
  position: { x: 100, y: 50 }
};

const SECOND_UNPLACED = [unplaced(BASIL_PLANT, 21), unplaced(BASIL_PLANT, 22)];

const SEEDBED_UNPLACED = [
  unplaced(BASIL_PLANT, 31),
  unplaced(BASIL_PLANT, 32),
  unplaced(BASIL_PLANT, 33)
];

export function buildUnplacedGround(
  crops: readonly LayoutCrop[] = [PLACED_PEPPER, ...GROUND_UNPLACED]
): PlacedBedSummary {
  return buildPlacedBed({
    id: GARDEN_IDS.ground,
    name: 'Suelo',
    width: 400,
    height: 100,
    position: { x: 0, y: 0 },
    rotation: 0,
    crops
  });
}

export function buildUnplacedGarden(
  ground: PlacedBedSummary | null = buildUnplacedGround()
): LocationLayoutResponse {
  const second = buildPlacedBed({
    id: SECOND_BED_ID,
    name: 'Arriate',
    width: 200,
    height: 100,
    position: { x: 0, y: 200 },
    rotation: 0,
    crops: SECOND_UNPLACED
  });
  const seedbed = {
    ...buildSeedbed(SEEDBED_UNPLACED),
    position: { x: 500, y: 0 }
  };
  return buildLocationLayout({
    placedBeds: [...(ground ? [ground] : []), second, seedbed],
    unplacedBeds: []
  });
}
