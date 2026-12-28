import { afterEach, describe, expect, it, vi } from 'vitest';

import { getAllLocations } from '../../src/services/locations.service';
import { buildLocation } from '../fixtures/locations/buildLocation';
import {
  API_URL,
  okResponse,
  requestUrls,
  stubFetchSequence
} from '../test-utils/stubFetch';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getAllLocations', () => {
  it('reads every page sorted by name with limit 100', async () => {
    const first = buildLocation({ id: 'loc-1', name: 'Albahaca' });
    const second = buildLocation({ id: 'loc-2', name: 'Zanahorias' });

    const fetchMock = stubFetchSequence(
      okResponse({
        data: [first],
        pagination: { page: 1, limit: 100, totalPages: 2, totalItems: 2 }
      }),
      okResponse({
        data: [second],
        pagination: { page: 2, limit: 100, totalPages: 2, totalItems: 2 }
      })
    );

    const locations = await getAllLocations();

    expect(locations).toEqual([first, second]);
    expect(requestUrls(fetchMock)).toEqual([
      `${API_URL}/api/v1/locations?pagination[page]=1&pagination[limit]=100&sort[name]=asc`,
      `${API_URL}/api/v1/locations?pagination[page]=2&pagination[limit]=100&sort[name]=asc`
    ]);
  });
});
