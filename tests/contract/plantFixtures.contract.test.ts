import { describe, expect, it } from 'vitest';

import { listPlantsResponse } from '../fixtures/plants/listPlants';
import { validateSchema } from './openApiContract';

describe('full plant fixtures conform to Plant', () => {
  it.each(listPlantsResponse.data)('$identity.name.primary', (plant) => {
    const receivedPlant: unknown = JSON.parse(JSON.stringify(plant));

    expect(plant.knowledge.rootSystem).toBeDefined();
    expect(validateSchema('Plant', receivedPlant)).toEqual([]);
  });
});
