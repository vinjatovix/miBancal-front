import { describe, expect, it } from 'vitest';

import type { AssociationCropPoint } from '../../../../../src/components/beds/associations/types/cropAssociationTypes';
import { withCatalogTaxonomy } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutCatalogTaxonomy';
import type { PlantLayoutInfo } from '../../../../../src/types/Plants/PlantLayoutInfo';
import { buildPlantLayoutInfo } from '../../../../fixtures/plants/buildPlantLayoutInfo';

function point(
  plantId: string,
  overrides: Partial<AssociationCropPoint> = {}
): AssociationCropPoint {
  return {
    id: `crop-${plantId}`,
    plantId,
    bedId: 'bed-a',
    commonName: plantId,
    x: 0,
    y: 0,
    vitalRadius: 20,
    ...overrides
  };
}

const TOMATO = buildPlantLayoutInfo({
  id: 'tomato',
  genus: 'Solanum',
  family: { id: 'solanaceae', name: 'Solanáceas', slug: 'solanaceas' }
});

describe('withCatalogTaxonomy', () => {
  it('fills genus and family of a crop from its plant in the catalog', () => {
    const plantsById = new Map<string, PlantLayoutInfo | null>([
      ['tomato', TOMATO]
    ]);

    const [crop] = withCatalogTaxonomy([point('tomato')], plantsById);

    expect(crop).toMatchObject({ genus: 'Solanum', familyId: 'solanaceae' });
  });

  it('prefers the catalog over the values carried by the crop', () => {
    const plantsById = new Map<string, PlantLayoutInfo | null>([
      ['tomato', TOMATO]
    ]);

    const [crop] = withCatalogTaxonomy(
      [point('tomato', { genus: 'Allium', familyId: 'old' })],
      plantsById
    );

    expect(crop).toMatchObject({ genus: 'Solanum', familyId: 'solanaceae' });
  });

  it('keeps the crop as it is while its plant is not resolved or is missing', () => {
    const plantsById = new Map<string, PlantLayoutInfo | null>([
      ['missing', null]
    ]);
    const pending = point('pending', { genus: 'Allium' });
    const missing = point('missing', { familyId: 'amaryllidaceae' });

    expect(withCatalogTaxonomy([pending, missing], plantsById)).toEqual([
      pending,
      missing
    ]);
  });
});
