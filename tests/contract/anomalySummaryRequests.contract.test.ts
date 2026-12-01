import { describe, expect, it } from 'vitest';

import {
  buildAnomalySummary,
  buildRetiredAnomalySummary
} from '../fixtures/anomalies/buildAnomalySummary';
import {
  DEFAULT_PLANT_THERMAL,
  buildPlantWithAnomalies,
  buildPlantWithThermal
} from '../fixtures/plants/buildPlant';
import {
  assertContractResponse,
  validateRequest,
  validateSchema
} from './openApiContract';

const SUMMARIES_BY_SLUGS_URL =
  '/api/v1/anomalies?filter[slug][in]=arana-roja,mildiu,pulgon-verde&fields[anomalies]=slug,name,category,status&pagination[limit]=100';

describe('anomaly summary requests contract', () => {
  it('accepts the summaries-by-slugs query', () => {
    expect(validateRequest('get', SUMMARIES_BY_SLUGS_URL)).toEqual([]);
  });

  it.each([1, 3])('accepts the catalog query for page %d', (pageNumber) => {
    expect(
      validateRequest(
        'get',
        `/api/v1/anomalies?fields[anomalies]=slug,name,scientificName,category,status&sort[name]=asc&pagination[page]=${pageNumber}&pagination[limit]=100`
      )
    ).toEqual([]);
  });

  it('validates a summary response against the anomaly list response schema', async () => {
    await expect(
      assertContractResponse({
        method: 'GET',
        path: '/api/v1/anomalies',
        status: 200,
        contentType: 'application/json',
        body: {
          data: [
            {
              id: '4f0f9a2e-7a0b-4a0e-9d52-2d6a8d1c0a11',
              ...buildAnomalySummary()
            },
            {
              id: '9c1d2e3f-4a5b-4c6d-8e7f-0a1b2c3d4e5f',
              ...buildRetiredAnomalySummary({
                slug: 'pulgon-verde',
                name: 'Pulgón verde',
                category: 'pest'
              })
            }
          ],
          pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 2 }
        }
      })
    ).resolves.toBeUndefined();
  });

  it('validates the plant fixtures with anomalies and thermal profile', () => {
    const withAnomalies = buildPlantWithAnomalies(['mildiu', 'pulgon-verde']);
    const withThermal = buildPlantWithThermal({
      upperCutoff: 30,
      sources: ['Cita bibliográfica']
    });

    expect(validateSchema('PlantAnomalies', withAnomalies.anomalies)).toEqual(
      []
    );
    expect(validateSchema('PlantThermal', DEFAULT_PLANT_THERMAL)).toEqual([]);
    expect(
      validateSchema('PlantThermal', withThermal.phenology.thermal)
    ).toEqual([]);
  });
});
