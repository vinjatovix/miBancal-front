import { useMemo } from 'react';

import type {
  DraftPlacement,
  GreenhouseMeta,
  ResolvedGreenhouse
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import type { GetServerPlacement } from './useLayoutDraft';

export function buildGreenhouseMetas(
  layout: LocationLayoutResponse
): ReadonlyMap<string, GreenhouseMeta> {
  return new Map(
    layout.greenhouses.map(({ id, name, width, height }) => [
      id,
      { id, name, width, height }
    ])
  );
}

export function resolvePlacedGreenhouses(
  metas: ReadonlyMap<string, GreenhouseMeta>,
  placements: ReadonlyMap<string, DraftPlacement>
): readonly ResolvedGreenhouse[] {
  return [...metas.values()].flatMap((meta) => {
    const placement = placements.get(meta.id);
    return placement?.position
      ? [
          {
            ...meta,
            position: placement.position,
            rotation: placement.rotation
          }
        ]
      : [];
  });
}

export function useLayoutGreenhouses(
  layout: LocationLayoutResponse,
  placements: ReadonlyMap<string, DraftPlacement>,
  getServerPlacement: GetServerPlacement
) {
  const greenhouseMetas = useMemo(() => buildGreenhouseMetas(layout), [layout]);
  return useMemo(() => {
    const effective = new Map(
      [...greenhouseMetas.keys()].map((id) => [
        id,
        placements.get(id) ?? getServerPlacement(id)
      ])
    );
    return {
      greenhouseMetas,
      placedGreenhouses: resolvePlacedGreenhouses(greenhouseMetas, effective),
      unplacedGreenhouses: [...greenhouseMetas.values()].filter(
        (meta) => effective.get(meta.id)?.position === null
      )
    };
  }, [greenhouseMetas, placements, getServerPlacement]);
}
