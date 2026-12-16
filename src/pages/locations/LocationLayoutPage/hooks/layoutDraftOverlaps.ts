import type { PlacementSnapshot } from '../../../../components/beds/layout/utils/layoutGeometry';
import type {
  DraftPlacement,
  GreenhouseMeta,
  ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import { effectiveRotation } from '../../../../shared/utils/bedShape/bedShapeGeometry';
import { findOverlappingBedIds } from '../../../../shared/utils/bedShape/footprintOverlap';
import type { BedShape } from '../../../../types/Bed/BedShape';
import type {
  BedPosition,
  LayoutPlacementItem,
  LocationLayoutResponse,
  UpdateLocationLayoutRequest
} from '../../../../types/Location/LocationLayout';
import type { BedMeta } from './layoutBedMetas';
import { serverPlacementLookup } from './useLayoutDraft';
import type { LayoutSaveRequest } from './useLayoutSaveMutation';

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

type ShapeOf = (id: string) => BedShape | null;

interface ChangedItem {
  readonly kind: 'beds' | 'greenhouses';
  readonly item: LayoutPlacementItem;
}

const GREENHOUSE_SHAPE: BedShape = { kind: 'rectangle' };

function samePosition(a: BedPosition | null, b: BedPosition | null): boolean {
  if (a === null || b === null) return a === b;
  return a.x === b.x && a.y === b.y;
}

function changedItem(
  id: string,
  placement: DraftPlacement,
  shape: BedShape,
  server: DraftPlacement
): LayoutPlacementItem | null {
  const rotation = effectiveRotation({ shape, rotation: placement.rotation });
  const rotated =
    rotation !== effectiveRotation({ shape, rotation: server.rotation });
  if (!rotated && samePosition(placement.position, server.position)) {
    return null;
  }
  return rotated
    ? { id, position: placement.position, rotation }
    : { id, position: placement.position };
}

function shapeLookup(
  bedMetas: ReadonlyMap<string, BedMeta>,
  greenhouseMetas: ReadonlyMap<string, GreenhouseMeta>
): ShapeOf {
  return (id) => {
    if (greenhouseMetas.has(id)) return GREENHOUSE_SHAPE;
    return bedMetas.get(id)?.shape ?? null;
  };
}

export function buildLayoutPlacements(
  placements: ReadonlyMap<string, DraftPlacement>,
  bedMetas: ReadonlyMap<string, BedMeta>,
  greenhouseMetas: ReadonlyMap<string, GreenhouseMeta>,
  layout: LocationLayoutResponse
): UpdateLocationLayoutRequest | null {
  const shapeOf = shapeLookup(bedMetas, greenhouseMetas);
  const serverOf = serverPlacementLookup(layout);
  const changes = [...placements.entries()].flatMap<ChangedItem>(
    ([id, placement]) => {
      const shape = shapeOf(id);
      const item = shape && changedItem(id, placement, shape, serverOf(id));
      if (!item) return [];
      return [{ kind: greenhouseMetas.has(id) ? 'greenhouses' : 'beds', item }];
    }
  );
  const beds = changes.filter((change) => change.kind === 'beds');
  const greenhouses = changes.filter((change) => change.kind === 'greenhouses');
  if (changes.length === 0) return null;
  return {
    ...(beds.length > 0 ? { beds: beds.map((change) => change.item) } : {}),
    ...(greenhouses.length > 0
      ? { greenhouses: greenhouses.map((change) => change.item) }
      : {})
  };
}

export function draftSnapshots(
  body: UpdateLocationLayoutRequest,
  placements: ReadonlyMap<string, DraftPlacement>,
  shapeOf: (id: string) => BedShape
): readonly PlacementSnapshot[] {
  return [...(body.beds ?? []), ...(body.greenhouses ?? [])].map(({ id }) => {
    const placement = placements.get(id) ?? { position: null, rotation: 0 };
    return {
      id,
      position: placement.position,
      rotation: effectiveRotation({
        shape: shapeOf(id),
        rotation: placement.rotation
      })
    };
  });
}

export function buildSaveRequest(
  placements: ReadonlyMap<string, DraftPlacement>,
  bedMetas: ReadonlyMap<string, BedMeta>,
  greenhouseMetas: ReadonlyMap<string, GreenhouseMeta>,
  layout: LocationLayoutResponse
): LayoutSaveRequest | null {
  const body = buildLayoutPlacements(
    placements,
    bedMetas,
    greenhouseMetas,
    layout
  );
  if (!body) return null;
  const shapeOf = (id: string) => bedMetas.get(id)?.shape ?? GREENHOUSE_SHAPE;
  return { body, snapshots: draftSnapshots(body, placements, shapeOf) };
}
