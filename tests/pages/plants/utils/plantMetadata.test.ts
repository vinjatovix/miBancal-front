import { describe, expect, it } from 'vitest';

import {
  plantMetadataDescription,
  plantMetadataName
} from '../../../../src/pages/plants/utils/plantMetadata';
import type { Plant } from '../../../../src/types/Plants/Plant';
import { buildPlant } from '../../../fixtures/plants/buildPlant';
import { omitKeys } from '../../../fixtures/omitKeys';

function buildNamedPlant(primary: string, scientificName?: string): Plant {
  const plant = buildPlant();
  return {
    ...plant,
    identity: {
      ...plant.identity,
      name: { primary, aliases: [] },
      scientificName
    }
  };
}

describe('plantMetadataName', () => {
  it.each([
    ['cilantro', 'coriandrum sativum', 'Cilantro (Coriandrum sativum)'],
    ['cilantro', undefined, 'Cilantro'],
    ['Aloe vera', 'aloe vera', 'Aloe vera']
  ])(
    'names %s with the scientific name %s',
    (primary, scientific, expected) => {
      expect(plantMetadataName(buildNamedPlant(primary, scientific))).toBe(
        expected
      );
    }
  );
});

describe('plantMetadataDescription', () => {
  it('leaves out the harvest without months', () => {
    const plant = buildPlant();

    expect(
      plantMetadataDescription({
        ...plant,
        phenology: { ...plant.phenology, harvest: { months: [] } }
      })
    ).toBe(
      'Perejil (Petroselinum crispum). Siembra: enero-septiembre. Meses del hemisferio norte, con cuidados, plagas y asociaciones.'
    );
  });

  it('describes a plant that arrives without phenology', () => {
    const plant = omitKeys(buildPlant(), ['phenology']) as Plant;

    expect(plantMetadataDescription(plant)).toBe(
      'Perejil (Petroselinum crispum). Cuidados, plagas y asociaciones en el huerto.'
    );
  });
});
