import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';

export const HOLE_CLUSTER_MAX_DISTANCE_CM = 1.0;

export interface HoleCluster {
  readonly id: string;
  readonly holeId: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly seedLotId?: string;
  readonly centroid: Coordinates;
  readonly count: number;
  readonly cropIds: readonly string[];
  readonly crops: readonly CropPlacementItem[];
}

function computeCentroid(crops: readonly CropPlacementItem[]): Coordinates {
  let sumX = 0;
  let sumY = 0;
  for (const crop of crops) {
    sumX += crop.position.x;
    sumY += crop.position.y;
  }
  return {
    x: Math.round((sumX / crops.length) * 1000) / 1000,
    y: Math.round((sumY / crops.length) * 1000) / 1000
  };
}

function areCropsAdjacent(a: CropPlacementItem, b: CropPlacementItem): boolean {
  return (
    Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y) <=
    HOLE_CLUSTER_MAX_DISTANCE_CM
  );
}

function buildComponents(
  crops: readonly CropPlacementItem[]
): readonly (readonly CropPlacementItem[])[] {
  const visited = new Set<string>();
  const components: CropPlacementItem[][] = [];

  for (const startCrop of crops) {
    if (visited.has(startCrop.id)) continue;

    const component: CropPlacementItem[] = [];
    const queue: CropPlacementItem[] = [startCrop];
    visited.add(startCrop.id);

    while (queue.length > 0) {
      const current = queue.shift()!;
      component.push(current);

      for (const candidate of crops) {
        if (
          !visited.has(candidate.id) &&
          areCropsAdjacent(current, candidate)
        ) {
          visited.add(candidate.id);
          queue.push(candidate);
        }
      }
    }

    components.push(component);
  }

  return components;
}

export function clusterBedHoles(
  crops: readonly CropPlacementItem[]
): readonly HoleCluster[] {
  const groupsByBedAndHole = new Map<string, CropPlacementItem[]>();

  for (const crop of crops) {
    if (!crop.holeId) continue;
    const key = `${crop.bedId}::${crop.holeId}`;
    const list = groupsByBedAndHole.get(key) ?? [];
    list.push(crop);
    groupsByBedAndHole.set(key, list);
  }

  const clusters: HoleCluster[] = [];

  for (const groupCrops of groupsByBedAndHole.values()) {
    const components = buildComponents(groupCrops);
    for (let i = 0; i < components.length; i += 1) {
      const comp = components[i];
      const holeId = comp[0].holeId!;
      clusters.push({
        id: `${holeId}-${i}`,
        holeId,
        bedId: comp[0].bedId,
        plantId: comp[0].plantId,
        seedLotId: comp[0].seedLotId,
        centroid: computeCentroid(comp),
        count: comp.length,
        cropIds: comp.map((c) => c.id),
        crops: comp
      });
    }
  }

  return clusters;
}
