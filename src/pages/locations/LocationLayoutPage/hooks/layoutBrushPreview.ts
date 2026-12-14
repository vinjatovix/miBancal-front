import type { BrushCandidatePosition } from '../../../../types/PlantInstance/brushSelectionTypes';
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

export function buildBrushPreviewCrops({
  isDrawing,
  strokeBedId,
  candidates,
  activePlant
}: BrushPreviewInput): BrushPreviewCrops | null {
  if (!isDrawing || !strokeBedId || !activePlant) return null;
  const validCandidates = candidates.filter((candidate) => candidate.isValid);
  if (validCandidates.length === 0) return null;

  const { identity } = activePlant;
  const familyId = familyIdOf(identity.family);
  const crops = validCandidates.map(
    (candidate, index): CropPlacementItem => ({
      id: `brush-preview-${strokeBedId}-${index}`,
      bedId: strokeBedId,
      plantId: activePlant.id,
      commonName: identity.name.primary,
      scientificName: identity.scientificName,
      familyId,
      genus: identity.genus,
      position: candidate.position,
      vitalRadius: candidate.vitalRadius,
      growthStatus: 'planted',
      version: 0,
      isNew: true
    })
  );
  return { bedId: strokeBedId, crops };
}
