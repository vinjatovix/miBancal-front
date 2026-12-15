import type { PlantFamilyRef } from '../../../src/types/FamilySummary';
import type { Plant } from '../../../src/types/Plants/Plant';
import type { PlantEcologicalTraits } from '../../../src/types/Plants/PlantMutation';
import type { PlantThermal } from '../../../src/types/Plants/PlantThermal';
import { listPlantsResponse } from './listPlants';

export function buildPlant(overrides: Partial<Plant> = {}): Plant {
  return { ...listPlantsResponse.data[0], ...overrides };
}

export function buildPlantWithEcological(
  ecological: PlantEcologicalTraits
): Plant {
  const plant = buildPlant();
  return { ...plant, traits: { ...plant.traits, ecological } };
}

export function buildPlantWithFamily(family: PlantFamilyRef): Plant {
  const plant = buildPlant();
  return { ...plant, identity: { ...plant.identity, family } };
}

export function buildPlantWithLifecycle(
  lifecycle: Plant['traits']['lifecycle']
): Plant {
  const plant = buildPlant();
  return { ...plant, traits: { ...plant.traits, lifecycle } };
}

export function buildPlantWithLight(
  light: Partial<Plant['knowledge']['light']>
): Plant {
  const plant = buildPlant();
  return {
    ...plant,
    knowledge: {
      ...plant.knowledge,
      light: { ...plant.knowledge.light, ...light }
    }
  };
}

export function buildPlantWithWatering(
  watering: Partial<Plant['knowledge']['watering']>
): Plant {
  const plant = buildPlant();
  return {
    ...plant,
    knowledge: {
      ...plant.knowledge,
      watering: { ...plant.knowledge.watering, ...watering }
    }
  };
}

export const DEFAULT_PLANT_THERMAL: PlantThermal = {
  baseTemperature: 10,
  milestones: [
    { milestone: 'harvest', targetGdd: 1200, fromEvent: 'transplant' }
  ]
};

export function buildPlantWithAnomalies(
  slugs: string[],
  overrides: Partial<Plant> = {}
): Plant {
  return buildPlant({ anomalies: slugs, ...overrides });
}

export function buildPlantWithThermal(
  thermal: Partial<PlantThermal> = {},
  overrides: Partial<Plant> = {}
): Plant {
  const plant = buildPlant(overrides);
  return {
    ...plant,
    phenology: {
      ...plant.phenology,
      thermal: { ...DEFAULT_PLANT_THERMAL, ...thermal }
    }
  };
}
