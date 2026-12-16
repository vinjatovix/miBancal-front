import type { ResolvedGreenhouse } from '../../../components/beds/layout/utils/layoutTypes';
import { bedFootprint } from '../bedShape/bedShapeGeometry';
import type { BedPlacement } from '../bedShape/bedShapeTypes';
import type { PolygonFootprint } from '../bedShape/footprintContainment';

export function greenhouseToPlacement(
  greenhouse: ResolvedGreenhouse
): BedPlacement {
  return {
    shape: { kind: 'rectangle' },
    width: greenhouse.width,
    height: greenhouse.height,
    position: greenhouse.position,
    rotation: greenhouse.rotation
  };
}

export function greenhouseFootprint(
  greenhouse: ResolvedGreenhouse
): PolygonFootprint {
  const footprint = bedFootprint(greenhouseToPlacement(greenhouse));
  return footprint.type === 'polygon'
    ? footprint
    : { type: 'polygon', vertices: [] };
}
