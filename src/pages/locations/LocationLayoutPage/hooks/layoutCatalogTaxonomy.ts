import type { AssociationCropPoint } from '../../../../components/beds/associations/types/cropAssociationTypes';
import { resolveFamilyId } from '../../../../components/beds/visualizer/utils/resolveCrop';
import type { PlantLayoutInfo } from '../../../../types/Plants/PlantLayoutInfo';

export function withCatalogTaxonomy(
  points: readonly AssociationCropPoint[],
  plantsById: ReadonlyMap<string, PlantLayoutInfo | null>
): readonly AssociationCropPoint[] {
  return points.map((point) => {
    const plant = plantsById.get(point.plantId);
    if (!plant) return point;
    return {
      ...point,
      genus: plant.identity.genus,
      familyId: resolveFamilyId(plant.identity.family)
    };
  });
}
