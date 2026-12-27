import { describe, expect, it } from 'vitest';

import { PAGINATION_LIMIT_MAX } from '../../src/services/listQuery';
import {
  buildSeedLotListQuery,
  SEED_LOT_LIST_QUERY_KEYS,
  SEED_LOT_PAGE_SIZE
} from '../../src/services/seedLotListQuery';

const PLANT_ID = '5f0c3a8e-1b2d-4e6f-8a9b-0c1d2e3f4a5b';

function decoded(query: string): string {
  return decodeURIComponent(query);
}

describe('buildSeedLotListQuery', () => {
  it('builds the default list query without plant filter', () => {
    const query = buildSeedLotListQuery({
      page: 1,
      limit: SEED_LOT_PAGE_SIZE
    });

    expect(decoded(query)).toBe('pagination[page]=1&pagination[limit]=20');
  });

  it('includes filter[plantId][eq] when plantId is provided', () => {
    const query = buildSeedLotListQuery({
      plantId: PLANT_ID,
      page: 2,
      limit: 20
    });

    expect(decoded(query)).toBe(
      `filter[plantId][eq]=${PLANT_ID}&pagination[page]=2&pagination[limit]=20`
    );
  });

  it('leaves out plantId filter when no plantId is provided', () => {
    const query = buildSeedLotListQuery({
      page: 1,
      limit: 20
    });

    expect(decoded(query)).not.toContain('filter[plantId]');
  });

  it('clamps the page size to the contract maximum', () => {
    const query = buildSeedLotListQuery({
      page: 1,
      limit: 500
    });

    expect(decoded(query)).toContain(
      `pagination[limit]=${PAGINATION_LIMIT_MAX}`
    );
  });

  it('uses a page size of 20', () => {
    expect(SEED_LOT_PAGE_SIZE).toBe(20);
  });

  it('declares the contract keys', () => {
    expect(SEED_LOT_LIST_QUERY_KEYS).toEqual({
      plantId: 'filter[plantId][eq]',
      plantIdIn: 'filter[plantId][in]',
      locationId: 'filter[locationId][eq]'
    });
  });
});
