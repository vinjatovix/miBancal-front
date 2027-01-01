import { describe, expect, it } from 'vitest';

import {
  buildCultivationLogListQuery,
  CULTIVATION_LOG_PAGE_LIMIT
} from '../../src/services/cultivationLogListQuery';
import {
  LOG_BED_ID,
  LOG_CROP_ID
} from '../fixtures/cultivationLog/buildCultivationLogEntry';

function queryOf(
  request: Parameters<typeof buildCultivationLogListQuery>[0]
): string {
  return decodeURIComponent(buildCultivationLogListQuery(request));
}

describe('buildCultivationLogListQuery', () => {
  it('asks for 25 entries from newest to oldest by default', () => {
    expect(CULTIVATION_LOG_PAGE_LIMIT).toBe(25);
    expect(queryOf({})).toBe('sort[date]=desc&pagination[limit]=25');
  });

  it('asks for the given number of entries', () => {
    expect(queryOf({ limit: 100 })).toBe(
      'sort[date]=desc&pagination[limit]=100'
    );
  });

  it('serializes the four filters and the cursor', () => {
    expect(
      queryOf({
        type: 'harvest',
        scope: 'instance',
        bedId: LOG_BED_ID,
        plantInstanceId: LOG_CROP_ID,
        cursor: 'cursor-2'
      })
    ).toBe(
      [
        'filter[type][eq]=harvest',
        'filter[scope][eq]=instance',
        `filter[bedId][eq]=${LOG_BED_ID}`,
        `filter[plantInstanceId][eq]=${LOG_CROP_ID}`,
        'sort[date]=desc',
        'pagination[limit]=25',
        'pagination[cursor]=cursor-2'
      ].join('&')
    );
  });

  it('can read the log from oldest to newest', () => {
    expect(queryOf({ sort: 'asc' })).toBe(
      'sort[date]=asc&pagination[limit]=25'
    );
  });

  it('serializes permission filter when provided and omits it when absent', () => {
    expect(queryOf({ permission: 'editor' })).toContain(
      'filter[permission][eq]=editor'
    );
    expect(queryOf({ permission: 'owner' })).toContain(
      'filter[permission][eq]=owner'
    );
    expect(queryOf({})).not.toContain('filter[permission][eq]');
  });

  it('serializes from date as filter[date][gte]', () => {
    const request = { from: '2025-04-01' };

    const query = queryOf(request);

    expect(query).toContain('filter[date][gte]=2025-04-01');
  });

  it('serializes to date as filter[date][lte]', () => {
    const request = { to: '2025-04-15' };

    const query = queryOf(request);

    expect(query).toContain('filter[date][lte]=2025-04-15');
  });

  it('serializes both from and to dates when both are provided', () => {
    const request = { from: '2025-04-01', to: '2025-04-15' };

    const query = queryOf(request);

    expect(query).toContain('filter[date][gte]=2025-04-01');
    expect(query).toContain('filter[date][lte]=2025-04-15');
  });

  it('serializes identical dates for single day filtering', () => {
    const request = { from: '2025-04-10', to: '2025-04-10' };

    const query = queryOf(request);

    expect(query).toContain('filter[date][gte]=2025-04-10');
    expect(query).toContain('filter[date][lte]=2025-04-10');
  });

  it('omits date filters when from and to are absent', () => {
    const request = {};

    const query = queryOf(request);

    expect(query).not.toContain('filter[date][gte]');
    expect(query).not.toContain('filter[date][lte]');
  });

  it('never sends a page number', () => {
    const query = queryOf({ type: 'watering', cursor: 'cursor-2' });

    expect(query).toContain('pagination[cursor]=cursor-2');
    expect(query).not.toContain('pagination[page]');
  });
});
