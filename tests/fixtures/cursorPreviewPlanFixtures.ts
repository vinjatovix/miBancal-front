import { SEEDBED_TYPE } from '../../src/types/Bed/Bed';
import type { ResolvedBed } from '../../src/components/beds/layout/utils/layoutTypes';
import { findBedAtPoint } from '../../src/components/beds/layout/utils/plantPlacementGeometry';
import {
  planCursorPreview,
  type CursorPreviewInput
} from '../../src/pages/locations/LocationLayoutPage/hooks/cursorPreviewPlan';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../src/types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../src/types/PlantInstance/plantPlacementTypes';
import type { Coordinates } from '../../src/types/PlantInstance/PlantInstance';
import { buildPlantListItem } from './plants/buildPlantListItem';
import { buildCropPlacementItem } from './plantInstances/buildPlantInstance';

export const BED_A: ResolvedBed = {
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

export const BED_B: ResolvedBed = {
  ...BED_A,
  id: 'bed-b',
  position: { x: 200, y: 0 }
};

export const SEEDBED: ResolvedBed = {
  ...BED_A,
  id: 'seedbed',
  width: 50,
  height: 50,
  position: { x: 0, y: 200 },
  bedType: SEEDBED_TYPE
};

export function plantWithSpacing(min: number) {
  const base = buildPlantListItem();
  return buildPlantListItem({
    id: 'plant-1',
    traits: { ...base.traits, spacingCm: { min, max: min * 2 } }
  });
}

export const PLANT = plantWithSpacing(40);
export const PLANT_RADIUS = 20;

export function cropAt(
  bedId: string,
  position: Coordinates,
  overrides: Partial<CropPlacementItem> = {}
): CropPlacementItem {
  return buildCropPlacementItem({
    id: `crop-${bedId}-${position.x}-${position.y}`,
    bedId,
    position,
    vitalRadius: 15,
    ...overrides
  });
}

export function cropsOf(
  bedId: string,
  crops: readonly CropPlacementItem[]
): ReadonlyMap<string, readonly CropPlacementItem[]> {
  return new Map([[bedId, crops]]);
}

export function input(
  overrides: Partial<CursorPreviewInput> = {}
): CursorPreviewInput {
  const { hover } = { ...hoverAt(50, 50), ...overrides };
  const beds = [BED_A, BED_B, SEEDBED];
  const hoveredBed = hover ? findBedAtPoint(beds, hover.global) : null;
  return {
    hover,
    toolMode: PLANTING_TOOLS.brush,
    brushPattern: BRUSH_PATTERNS.individual,
    activePlant: PLANT,
    activeBedId: hoveredBed?.id ?? null,
    beds,
    cropsByBed: new Map(),
    seedCount: 1,
    isSuspended: false,
    ...overrides
  };
}

export function hoverAt(x: number, y: number, isOverCrop = false) {
  return { hover: { global: { x, y }, isOverCrop } };
}

export function brushOn(
  bedId: string,
  overrides: Partial<CursorPreviewInput> = {}
) {
  return input({ activeBedId: bedId, ...overrides });
}

export function states(value: ReturnType<typeof planCursorPreview>) {
  return value?.items.map(({ local, hasCollision, isOutOfBounds }) => ({
    local,
    hasCollision,
    isOutOfBounds
  }));
}
