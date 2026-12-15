import { describe, expect, it } from 'vitest';

import {
  seedLotKeys,
  seedLotMutationKeys
} from '../../../src/shared/reactQuery/seedLotKeys';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const OTHER_USER_ID = '00000000-0000-4000-8000-000000000002';
const SEED_LOT_ID = '0b7f1c2e-5d4a-4c1b-9f3e-2a6d8e1f4b70';
const FILTERS = { plantId: '5f0c3a8e-1b2d-4e6f-8a9b-0c1d2e3f4a5b', page: 1 };

describe('seedLotKeys', () => {
  it('scopes every key to the user', () => {
    expect(seedLotKeys.all(USER_ID)).toEqual(['seed-lots', USER_ID]);
  });

  it('builds the lists key under the user scope', () => {
    expect(seedLotKeys.lists(USER_ID)).toEqual(['seed-lots', USER_ID, 'list']);
  });

  it('builds a list key with its filters', () => {
    expect(seedLotKeys.list(USER_ID, FILTERS)).toEqual([
      'seed-lots',
      USER_ID,
      'list',
      FILTERS
    ]);
  });

  it('builds the detail key of one seed lot', () => {
    expect(seedLotKeys.detail(USER_ID, SEED_LOT_ID)).toEqual([
      'seed-lots',
      USER_ID,
      'detail',
      SEED_LOT_ID
    ]);
  });

  it('makes lists a prefix of every list', () => {
    const lists = seedLotKeys.lists(USER_ID);
    const list = seedLotKeys.list(USER_ID, FILTERS);

    expect(list.slice(0, lists.length)).toEqual(lists);
  });

  it('never shares a list key between different users', () => {
    expect(seedLotKeys.list(USER_ID, FILTERS)).not.toEqual(
      seedLotKeys.list(OTHER_USER_ID, FILTERS)
    );
  });

  it('never shares a detail key between different users', () => {
    expect(seedLotKeys.detail(USER_ID, SEED_LOT_ID)).not.toEqual(
      seedLotKeys.detail(OTHER_USER_ID, SEED_LOT_ID)
    );
  });
});

describe('seedLotMutationKeys', () => {
  it('groups every seed lot mutation', () => {
    expect(seedLotMutationKeys.all).toEqual(['seed-lots', 'mutation']);
  });
});
