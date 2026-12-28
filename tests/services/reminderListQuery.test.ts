import { describe, expect, it } from 'vitest';

import { PAGINATION_LIMIT_MAX } from '../../src/services/listQuery';
import {
  buildReminderListQuery,
  REMINDER_LIST_QUERY_KEYS,
  REMINDER_PAGE_SIZE
} from '../../src/services/reminderListQuery';

const BED_ID = '0b5d1c3e-8f1a-4c2b-9d3e-7a6b5c4d3e2f';

function decoded(query: string): string {
  return decodeURIComponent(query);
}

describe('buildReminderListQuery', () => {
  it('builds the default agenda query', () => {
    const query = buildReminderListQuery({
      status: 'pending',
      page: 1,
      limit: REMINDER_PAGE_SIZE
    });

    expect(decoded(query)).toBe(
      'filter[status][eq]=pending&sort[scheduledDate]=asc&pagination[page]=1&pagination[limit]=50'
    );
  });

  it('builds every filter, the sort and the pagination in that order', () => {
    const query = buildReminderListQuery({
      type: 'watering',
      bedId: BED_ID,
      scheduledFrom: '2026-12-01',
      scheduledTo: '2026-12-31',
      page: 2,
      limit: 50
    });

    expect(decoded(query)).toBe(
      `filter[type][eq]=watering&filter[bedId][eq]=${BED_ID}&filter[scheduledDate][gte]=2026-12-01&filter[scheduledDate][lte]=2026-12-31&sort[scheduledDate]=asc&pagination[page]=2&pagination[limit]=50`
    );
  });

  it('leaves out the status filter when no status is given', () => {
    const query = buildReminderListQuery({ page: 1, limit: 50 });

    expect(decoded(query)).not.toContain('filter[status]');
  });

  it('serializes permission filter when provided and omits it when absent', () => {
    const queryEditor = buildReminderListQuery({
      page: 1,
      limit: 50,
      permission: 'editor'
    });
    expect(decoded(queryEditor)).toContain('filter[permission][eq]=editor');

    const queryOwner = buildReminderListQuery({
      page: 1,
      limit: 50,
      permission: 'owner'
    });
    expect(decoded(queryOwner)).toContain('filter[permission][eq]=owner');

    const queryWithout = buildReminderListQuery({ page: 1, limit: 50 });
    expect(decoded(queryWithout)).not.toContain('filter[permission][eq]');
  });

  it('always sorts by scheduled date ascending', () => {
    const query = buildReminderListQuery({ page: 3, limit: 10 });

    expect(decoded(query)).toContain('sort[scheduledDate]=asc');
  });

  it('clamps the page size to the contract maximum', () => {
    const query = buildReminderListQuery({ page: 1, limit: 500 });

    expect(decoded(query)).toContain(
      `pagination[limit]=${PAGINATION_LIMIT_MAX}`
    );
  });

  it('uses a page size of 50', () => {
    expect(REMINDER_PAGE_SIZE).toBe(50);
  });

  it('declares the contract keys, including the ones kept for later', () => {
    expect(REMINDER_LIST_QUERY_KEYS).toEqual({
      status: 'filter[status][eq]',
      type: 'filter[type][eq]',
      bedId: 'filter[bedId][eq]',
      permission: 'filter[permission][eq]',
      scheduledFrom: 'filter[scheduledDate][gte]',
      scheduledTo: 'filter[scheduledDate][lte]',
      plantInstanceIdsHas: 'filter[plantInstanceIds][has]',
      plantInstanceIdsHasAny: 'filter[plantInstanceIds][hasAny]',
      anomaly: 'filter[anomaly][eq]',
      sort: 'sort[scheduledDate]'
    });
  });
});
