import type { ResolvedBed } from '../../src/components/beds/layout/utils/layoutTypes';
import type { TransplantPlacementContext } from '../../src/pages/locations/LocationLayoutPage/hooks/transplantPlacementState';
import { SEEDBED_TYPE } from '../../src/types/Bed/Bed';
import type { UnplacedCrop } from '../../src/types/PlantInstance/plantPlacementTypes';
import { buildRectangleShape } from './beds/buildBedShape';
import { omitKeys } from './omitKeys';
import { buildCropPlacementItem } from './plantInstances/buildPlantInstance';

export const STROKE_BED: ResolvedBed = {
  id: 'bed-1',
  name: 'Bancal 1',
  width: 200,
  height: 100,
  shape: buildRectangleShape(),
  bedType: 'raised_bed',
  position: { x: 0, y: 0 },
  rotation: 0
};

export const STROKE_SEEDBED: ResolvedBed = {
  ...STROKE_BED,
  bedType: SEEDBED_TYPE
};

export function buildUnplacedCrop(
  id: string,
  vitalRadius: number,
  bedId = STROKE_BED.id
): UnplacedCrop {
  return omitKeys(buildCropPlacementItem({ id, bedId, vitalRadius }), [
    'position'
  ]);
}

export function buildUnplacedCrops(
  radii: readonly number[]
): readonly UnplacedCrop[] {
  return radii.map((radius, index) =>
    buildUnplacedCrop(`crop-${index + 1}`, radius)
  );
}

export function buildStrokeContext(
  radii: readonly number[],
  overrides: Partial<TransplantPlacementContext> = {}
): TransplantPlacementContext {
  return {
    bed: STROKE_BED,
    destinationCrops: [],
    items: buildUnplacedCrops(radii),
    ...overrides
  };
}
