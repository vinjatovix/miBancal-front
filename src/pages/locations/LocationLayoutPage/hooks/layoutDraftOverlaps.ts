import type { PlacementSnapshot } from '../../../../components/beds/layout/utils/layoutGeometry';
import {
  ITEM_KINDS,
  type DraftPlacement,
  type GreenhouseMeta,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import { effectiveRotation } from '../../../../shared/utils/bedShape/bedShapeGeometry';
import { findOverlappingBedIds } from '../../../../shared/utils/bedShape/footprintOverlap';
import { BED_SHAPE_KINDS, type BedShape } from '../../../../types/Bed/BedShape';
import type {
  LayoutPlacementItem,
  LocationLayoutResponse,
  UpdateLocationLayoutRequest
} from '../../../../types/Location/LocationLayout';
import type { BedMeta } from './layoutBedMetas';
import { samePosition } from './placementEquality';
import { serverPlacementLookup } from './useLayoutDraft';
import type { LayoutSaveRequest } from './useLayoutSaveMutation';
import { type LayoutItem } from './interaction/layoutInteractionTypes';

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

type ShapeOf = (id: string) => BedShape | null;

interface ChangedItem {
  readonly kind: LayoutItem['kind'];
  readonly item: LayoutPlacementItem;
}

export const GREENHOUSE_SHAPE: BedShape = {
  kind: BED_SHAPE_KINDS.rectangle
};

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
      return [
        {
          kind: greenhouseMetas.has(id)
            ? ITEM_KINDS.greenhouse
            : ITEM_KINDS.bed,
          item
        }
      ];
    }
  );
  const beds = changes.filter((change) => change.kind === ITEM_KINDS.bed);
  const greenhouses = changes.filter(
    (change) => change.kind === ITEM_KINDS.greenhouse
  );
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
