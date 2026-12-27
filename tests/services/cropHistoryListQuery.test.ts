import { describe, expect, it } from 'vitest';

import { buildCropHistoryQuery } from '../../src/services/cropHistoryListQuery';
import { PAGINATION_LIMIT_MAX } from '../../src/services/listQuery';

describe('buildCropHistoryQuery', () => {
  it('leaves the end reason out for the crops the garden keeps', () => {
    expect(
      decodeURIComponent(buildCropHistoryQuery(['b1', 'b2'], 'kept', 1))
    ).toBe('filter[bedId][in]=b1,b2&pagination[page]=1&pagination[limit]=500');
  });

  it('names the three discarded reasons', () => {
    expect(
      decodeURIComponent(buildCropHistoryQuery(['b1'], 'discarded', 2))
    ).toBe(
      'filter[bedId][in]=b1&filter[endReason][in]=mistake,not_germinated,thinned&pagination[page]=2&pagination[limit]=500'
    );
  });

  it('does not raise the limit of the other lists', () => {
    expect(PAGINATION_LIMIT_MAX).toBe(100);
  });
});
