import type { BedEnvironment, BedType } from '../../../../types/Bed/Bed';
import type { BedShape } from '../../../../types/Bed/BedShape';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';

export interface BedMeta {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly shape: BedShape;
  readonly bedType?: BedType;
  readonly environment?: BedEnvironment;
}

export function buildMetas(
  layout: LocationLayoutResponse
): Map<string, BedMeta> {
  const metas = new Map<string, BedMeta>();
  for (const bed of [...layout.placedBeds, ...layout.unplacedBeds]) {
    const { id, name, width, height, shape, bedType, environment } = bed;
    metas.set(id, { id, name, width, height, shape, bedType, environment });
  }
  return metas;
}
