import { describe, expect, it } from 'vitest';

import {
  buildTransplantRequestBody,
  buildTransplantResponse
} from '../fixtures/plantInstances/buildTransplantResponse';
import { validateSchema } from './openApiContract';

describe('transplantPlantInstances contract', () => {
  it('accepts a request item with a position', () => {
    const body = buildTransplantRequestBody();

    expect(validateSchema('TransplantPlantInstancesRequest', body)).toEqual([]);
  });

  it('accepts a request item without a position', () => {
    const body = buildTransplantRequestBody({
      items: [
        {
          id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          version: 1,
          bedId: '7c9e6679-7425-40de-944b-e07fc1f90ae7'
        }
      ]
    });

    expect(validateSchema('TransplantPlantInstancesRequest', body)).toEqual([]);
  });

  it('accepts a request that mixes items with and without a position', () => {
    const body = buildTransplantRequestBody();
    const mixed = buildTransplantRequestBody({
      items: [
        ...body.items,
        {
          id: '3fa85f64-5717-4562-b3fc-2c963f66afa7',
          version: 1,
          bedId: body.items[0].bedId
        }
      ]
    });

    expect(validateSchema('TransplantPlantInstancesRequest', mixed)).toEqual(
      []
    );
  });

  it('matches the response fixture with PlantInstanceResponse', () => {
    const payload: unknown = JSON.parse(
      JSON.stringify(buildTransplantResponse())
    );

    expect(validateSchema('PlantInstanceResponse', payload)).toEqual([]);
  });
});
