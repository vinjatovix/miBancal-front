import type {
  Coordinates,
  TransplantPlantInstanceItem,
  TransplantPlantInstancesRequest
} from '../../../../types/PlantInstance/PlantInstance';
import type { TransplantCandidate } from './transplantPlan';

export function buildTransplantRequest(
  travellers: readonly TransplantCandidate[],
  destinationBedId: string,
  transplantedAt: string,
  positions: ReadonlyMap<string, Coordinates>
): TransplantPlantInstancesRequest {
  const items = travellers.map((crop): TransplantPlantInstanceItem => {
    const position = positions.get(crop.id);
    const item = {
      id: crop.id,
      version: crop.version,
      bedId: destinationBedId
    };
    return position ? { ...item, position } : item;
  });
  return { transplantedAt, items };
}
