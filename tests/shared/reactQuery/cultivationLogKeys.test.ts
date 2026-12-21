import { describe, expect, it } from 'vitest';

import { cultivationLogKeys } from '../../../src/shared/reactQuery/cultivationLogKeys';

const USER_ID = '00000000-0000-4000-8000-000000000001';

describe('cultivationLogKeys', () => {
  it('builds a list key with the user and the filters', () => {
    expect(cultivationLogKeys.list(USER_ID, { type: 'harvest' })).toEqual([
      'cultivation-log',
      USER_ID,
      'list',
      { type: 'harvest' }
    ]);
  });

  it('makes the lists of a user the prefix of each of their lists', () => {
    const list = cultivationLogKeys.list(USER_ID, {});

    expect(list.slice(0, 3)).toEqual(cultivationLogKeys.lists(USER_ID));
    expect(cultivationLogKeys.lists('other')).not.toEqual(
      cultivationLogKeys.lists(USER_ID)
    );
  });
});
