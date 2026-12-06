import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ScopeMatchSubject } from '../../../../../src/components/beds/associations/utils/botanicalScopeMatching';
import {
  assignRelationsToPlants,
  plantLoader,
  relationLoader
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutCatalogLoaders';
import { getPlantRelationsForPlants } from '../../../../../src/services/plantRelations.service';
import { getPlantsByIds } from '../../../../../src/services/plants.service';
import { buildBatchPlantRelation } from '../../../../fixtures/plantRelations/buildPlantRelation';
import { buildPlantLayoutInfo } from '../../../../fixtures/plants/buildPlantLayoutInfo';

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn()
}));

vi.mock('../../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);
const mockedGetRelations = vi.mocked(getPlantRelationsForPlants);

function plantIdsFrom(count: number): string[] {
  return Array.from(
    { length: count },
    (_, index) => `plant-${String(index).padStart(2, '0')}`
  );
}

const TOMATO: ScopeMatchSubject = {
  plantId: 'tomato',
  genus: 'Solanum',
  familyId: 'solanaceae'
};
const PEPPER: ScopeMatchSubject = {
  plantId: 'pepper',
  genus: 'Capsicum',
  familyId: 'solanaceae'
};
const ONION: ScopeMatchSubject = {
  plantId: 'onion',
  genus: 'Allium',
  familyId: 'amaryllidaceae'
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('plantLoader', () => {
  it('reads every plant requested in the same tick in one sorted call', async () => {
    const ids = plantIdsFrom(25);
    mockedGetPlantsByIds.mockImplementation((requested) =>
      Promise.resolve(
        new Map(
          requested
            .filter((id) => id !== 'plant-03')
            .map((id) => [id, buildPlantLayoutInfo({ id })])
        )
      )
    );

    const loads = [...ids].reverse().map((id) => plantLoader.load(id));
    const plants = await Promise.all(loads);

    expect(mockedGetPlantsByIds).toHaveBeenCalledTimes(1);
    expect(mockedGetPlantsByIds).toHaveBeenCalledWith(ids);
    expect(plants[ids.length - 1 - 3]).toBeNull();
    expect(plants.filter((plant) => plant === null)).toHaveLength(1);
  });
});

describe('assignRelationsToPlants', () => {
  const subjects = new Map([
    [TOMATO.plantId, TOMATO],
    [PEPPER.plantId, PEPPER],
    [ONION.plantId, ONION],
    ['lonely', { plantId: 'lonely' }]
  ]);

  it('assigns family, genus and broadcast relations to every plant they reach', () => {
    const byFamily = buildBatchPlantRelation({
      id: 'family',
      source: { scope: 'family', value: 'solanaceae' },
      target: { scope: 'plant', value: 'basil' }
    });
    const byGenus = buildBatchPlantRelation({
      id: 'genus',
      source: { scope: 'genus', value: 'Allium' },
      target: { scope: 'plant', value: 'basil' }
    });
    const broadcast = buildBatchPlantRelation({
      id: 'all',
      source: { scope: 'plant', value: 'basil' },
      target: { scope: 'all' }
    });

    const assigned = assignRelationsToPlants(
      [byFamily, byGenus, broadcast],
      subjects
    );

    const idsOf = (plantId: string) =>
      assigned.get(plantId)?.map((relation) => relation.id);
    expect(idsOf('tomato')).toEqual(['family', 'all']);
    expect(idsOf('pepper')).toEqual(['family', 'all']);
    expect(idsOf('onion')).toEqual(['genus', 'all']);
    expect(idsOf('lonely')).toEqual(['all']);
  });

  it('gives an empty list to a plant without relations', () => {
    const assigned = assignRelationsToPlants([], subjects);

    expect(assigned.get('tomato')).toEqual([]);
  });

  it('matches the genus of the plant, not the first word of its scientific name', () => {
    const plant = buildPlantLayoutInfo({
      id: 'odd',
      scientificName: 'Allium cepa',
      genus: 'Brassica'
    });
    const subject: ScopeMatchSubject = {
      plantId: plant.id,
      genus: plant.identity.genus
    };
    const brassica = buildBatchPlantRelation({
      id: 'brassica',
      source: { scope: 'genus', value: 'Brassica' },
      target: { scope: 'plant', value: 'basil' }
    });
    const allium = buildBatchPlantRelation({
      id: 'allium',
      source: { scope: 'genus', value: 'Allium' },
      target: { scope: 'plant', value: 'basil' }
    });

    const assigned = assignRelationsToPlants(
      [brassica, allium],
      new Map([[subject.plantId, subject]])
    );

    expect(assigned.get('odd')?.map((relation) => relation.id)).toEqual([
      'brassica'
    ]);
  });
});

describe('relationLoader', () => {
  it('reads the relations of every plant requested in the same tick in one call', async () => {
    const broadcast = buildBatchPlantRelation({
      id: 'all',
      source: { scope: 'plant', value: 'basil' },
      target: { scope: 'all' }
    });
    mockedGetRelations.mockResolvedValue([broadcast]);

    const [tomato, onion] = await Promise.all([
      relationLoader.load(TOMATO.plantId, TOMATO),
      relationLoader.load(ONION.plantId, ONION)
    ]);

    expect(mockedGetRelations).toHaveBeenCalledTimes(1);
    expect(mockedGetRelations).toHaveBeenCalledWith(['onion', 'tomato']);
    expect(tomato).toEqual([broadcast]);
    expect(onion).toEqual([broadcast]);
  });
});
