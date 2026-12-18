import type {
  BedPosition,
  LayoutCrop,
  LocationLayoutResponse,
  LocationLayoutSummary,
  PlacedBedSummary,
  UnplacedBedSummary
} from '../../../src/types/Location/LocationLayout';
import { buildRectangleShape } from '../beds/buildBedShape';
import { omitKeys } from '../omitKeys';

export function buildBedPosition(
  overrides: Partial<BedPosition> = {}
): BedPosition {
  return { x: 150, y: 200, ...overrides };
}

export function buildLayoutCrop(
  overrides: Partial<LayoutCrop> = {}
): LayoutCrop {
  return {
    id: '44444444-4444-4444-8444-444444444441',
    plantId: '55555555-5555-4555-8555-555555555551',
    position: { x: 30, y: 40 },
    growthStatus: 'growing',
    version: 0,
    enteredAt: '2026-03-01',
    ...overrides
  };
}

export function buildPlacedBed(
  overrides: Partial<PlacedBedSummary> = {}
): PlacedBedSummary {
  return {
    id: '22222222-2222-4222-8222-222222222221',
    name: 'Bancal Tomates 1',
    width: 120,
    height: 240,
    shape: buildRectangleShape(),
    position: buildBedPosition(),
    rotation: 90,
    netOrientation: 135,
    crops: [],
    ...overrides
  };
}

export function buildUnplacedBed(
  overrides: Partial<UnplacedBedSummary> = {}
): UnplacedBedSummary {
  return {
    id: '33333333-3333-4333-8333-333333333331',
    name: 'Bancal Vivero Auxiliar',
    width: 80,
    height: 120,
    shape: buildRectangleShape(),
    position: null,
    rotation: 0,
    ...overrides
  };
}

export function buildLocationLayoutSummary(
  overrides: Partial<LocationLayoutSummary> = {}
): LocationLayoutSummary {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Huerto de casa',
    northAngle: 45,
    width: 1500,
    height: 1000,
    version: 1,
    ...overrides
  };
}

export function buildLocationLayout(
  overrides: Partial<LocationLayoutResponse> = {}
): LocationLayoutResponse {
  return {
    location: buildLocationLayoutSummary(),
    placedBeds: [buildPlacedBed()],
    unplacedBeds: [buildUnplacedBed()],
    greenhouses: [],
    ...overrides
  };
}

export function buildLocationLayoutWithoutNorth(
  overrides: Partial<LocationLayoutResponse> = {}
): LocationLayoutResponse {
  return buildLocationLayout({
    location: omitKeys(buildLocationLayoutSummary(), ['northAngle']),
    ...overrides
  });
}
