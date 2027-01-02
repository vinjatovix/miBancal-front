import type { ResolvedGreenhouse } from '../../components/beds/layout/utils/layoutTypes';
import { bedFootprint } from './bedShape/bedShapeGeometry';
import type {
  BedPlacement,
  BoundingBox,
  Footprint
} from './bedShape/bedShapeTypes';
import { bedsAabb } from './bedShape/footprintOverlap';
import { greenhouseToPlacement } from './greenhouse/greenhousePlacement';

export interface GardenMeasures {
  readonly bounds: BoundingBox;
  readonly widthCm: number;
  readonly heightCm: number;
  readonly cultivatedCm2: number;
  readonly occupiedCm2: number;
}

function footprintArea(footprint: Footprint): number {
  if (footprint.type === 'circle') return Math.PI * footprint.radius ** 2;
  const { vertices } = footprint;
  const twiceArea = vertices.reduce((sum, from, index) => {
    const to = vertices[(index + 1) % vertices.length] ?? from;
    return sum + from.x * to.y - to.x * from.y;
  }, 0);
  return Math.abs(twiceArea) / 2;
}

export function bedArea(bed: BedPlacement): number {
  return footprintArea(bedFootprint(bed));
}

export function measureGarden(
  beds: readonly BedPlacement[],
  greenhouses: readonly ResolvedGreenhouse[]
): GardenMeasures | null {
  const placed = [...beds, ...greenhouses.map(greenhouseToPlacement)];
  if (placed.length === 0) return null;
  const bounds = bedsAabb(placed);
  const widthCm = bounds.maxX - bounds.minX;
  const heightCm = bounds.maxY - bounds.minY;
  return {
    bounds,
    widthCm,
    heightCm,
    cultivatedCm2: beds.reduce((sum, bed) => sum + bedArea(bed), 0),
    occupiedCm2: widthCm * heightCm
  };
}
