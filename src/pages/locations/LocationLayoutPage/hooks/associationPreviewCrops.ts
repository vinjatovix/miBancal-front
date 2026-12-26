import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { GroupMovePreview } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';

export interface BrushPreviewCrops {
  readonly bedId: string;
  readonly crops: readonly CropPlacementItem[];
}

export interface AssociationPreviewInput {
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly groupMovePreview: GroupMovePreview | null;
  readonly brushPreviewCrops?: BrushPreviewCrops | null;
}

function collectOverrides(
  groupMovePreview: GroupMovePreview | null
): ReadonlyMap<string, Coordinates> {
  const items = groupMovePreview?.items ?? [];
  return new Map(items.map((item) => [item.id, item.local]));
}

function applyOverrides(
  crops: readonly CropPlacementItem[],
  overrides: ReadonlyMap<string, Coordinates>
): readonly CropPlacementItem[] {
  if (overrides.size === 0) return crops;
  return crops.map((crop) => {
    const override = overrides.get(crop.id);
    return override ? { ...crop, position: override } : crop;
  });
}

export function buildAssociationCropsByBed({
  effectiveCropsByBed,
  groupMovePreview,
  brushPreviewCrops
}: AssociationPreviewInput): ReadonlyMap<string, readonly CropPlacementItem[]> {
  const overrides = collectOverrides(groupMovePreview);
  const hasBrushPreview =
    brushPreviewCrops != null && brushPreviewCrops.crops.length > 0;

  if (overrides.size === 0 && !hasBrushPreview) return effectiveCropsByBed;

  const next = new Map<string, readonly CropPlacementItem[]>();
  for (const [bedId, crops] of effectiveCropsByBed) {
    const repositioned = applyOverrides(crops, overrides);
    if (hasBrushPreview && brushPreviewCrops.bedId === bedId) {
      next.set(bedId, [...repositioned, ...brushPreviewCrops.crops]);
    } else {
      next.set(bedId, repositioned);
    }
  }

  if (hasBrushPreview && !effectiveCropsByBed.has(brushPreviewCrops.bedId)) {
    next.set(brushPreviewCrops.bedId, [...brushPreviewCrops.crops]);
  }

  return next;
}
