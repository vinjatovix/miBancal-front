import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  BrushCandidatePosition,
  CursorPreview
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';

export interface BrushPreviewInput {
  readonly isDrawing: boolean;
  readonly strokeBedId: string | null;
  readonly candidates: readonly BrushCandidatePosition[];
  readonly activePlant: PlantListItem | null;
}

export interface BrushPreviewCrops {
  readonly bedId: string;
  readonly crops: readonly CropPlacementItem[];
}

function familyIdOf(
  family: PlantListItem['identity']['family'] | undefined
): string | undefined {
  if (!family) return undefined;
  return typeof family === 'string' ? family : family.id;
}

function previewCrop(
  id: string,
  bedId: string,
  plant: PlantListItem,
  position: Coordinates,
  vitalRadius: number
): CropPlacementItem {
  const { identity } = plant;
  return {
    id,
    bedId,
    plantId: plant.id,
    commonName: identity.name.primary,
    scientificName: identity.scientificName,
    familyId: familyIdOf(identity.family),
    genus: identity.genus,
    position,
    vitalRadius,
    growthStatus: 'planted',
    version: 0,
    isNew: true
  };
}

export function buildBrushPreviewCrops({
  isDrawing,
  strokeBedId,
  candidates,
  activePlant
}: BrushPreviewInput): BrushPreviewCrops | null {
  if (!isDrawing || !strokeBedId || !activePlant) return null;
  const validCandidates = candidates.filter((candidate) => candidate.isValid);
  if (validCandidates.length === 0) return null;
  const crops = validCandidates.map((candidate, index) =>
    previewCrop(
      `brush-preview-${strokeBedId}-${index}`,
      strokeBedId,
      activePlant,
      candidate.position,
      candidate.vitalRadius
    )
  );
  return { bedId: strokeBedId, crops };
}

export function buildCursorPreviewCrops(
  preview: CursorPreview | null,
  activePlant: PlantListItem | null
): BrushPreviewCrops | null {
  if (!preview || !activePlant) return null;
  const { bedId } = preview;
  const crops = preview.items.flatMap((item, index) =>
    item.hasCollision || item.isOutOfBounds
      ? []
      : [
          previewCrop(
            `cursor-preview-${bedId}-${index}`,
            bedId,
            activePlant,
            item.local,
            item.vitalRadius
          )
        ]
  );
  return crops.length === 0 ? null : { bedId, crops };
}
