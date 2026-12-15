import type {
  DraftPlacement,
  ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import { effectiveRotation } from '../../../../shared/utils/bedShape/bedShapeGeometry';
import { findOverlappingBedIds } from '../../../../shared/utils/bedShape/footprintOverlap';
import type { BedLayoutPlacementInput } from '../../../../types/Location/LocationLayout';
import type { BedMeta } from './layoutBedMetas';

export function findDraftOverlaps(
  placedBeds: readonly ResolvedBed[]
): readonly string[] {
  return findOverlappingBedIds(
    placedBeds.map(({ id, shape, width, height, position, rotation }) => ({
      id,
      shape,
      width,
      height,
      position,
      rotation
    }))
  );
}

export function overlapMessage(
  bedIds: readonly string[],
  metas: ReadonlyMap<string, BedMeta>
): string {
  const names = bedIds
    .map((bedId) => metas.get(bedId)?.name)
    .filter((name): name is string => Boolean(name));
  return names.length >= 2
    ? t('bed.layout.overlap_error_named', { names: names.join(', ') })
    : t('bed.layout.overlap_error');
}

export function buildLayoutPlacements(
  placements: ReadonlyMap<string, DraftPlacement>,
  metas: ReadonlyMap<string, BedMeta>
): BedLayoutPlacementInput[] {
  return [...placements.entries()].map(([bedId, placement]) => {
    const shape = metas.get(bedId)?.shape ?? { kind: 'rectangle' };
    return {
      id: bedId,
      position: placement.position,
      rotation: effectiveRotation({ shape, rotation: placement.rotation })
    };
  });
}
