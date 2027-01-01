import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { bedKeys } from '../../../src/shared/reactQuery/bedKeys';
import { locationKeys } from '../../../src/shared/reactQuery/locationKeys';
import {
  invalidateBedCrops,
  plantInstanceKeys
} from '../../../src/shared/reactQuery/plantInstanceKeys';

const USER_ID = 'user-1';
const OTHER_USER_ID = 'user-2';

function seededClient(): QueryClient {
  const queryClient = new QueryClient();
  queryClient.setQueryData(plantInstanceKeys.byBeds(USER_ID, ['b1', 'b2']), {
    data: []
  });
  queryClient.setQueryData(plantInstanceKeys.byBeds(USER_ID, ['b3']), {
    data: []
  });
  queryClient.setQueryData(plantInstanceKeys.byBeds(OTHER_USER_ID, ['b1']), {
    data: []
  });
  queryClient.setQueryData(locationKeys.layout('loc-1'), { placedBeds: [] });
  queryClient.setQueryData(locationKeys.layout('loc-2'), { placedBeds: [] });
  queryClient.setQueryData(locationKeys.detail(USER_ID, 'loc-1'), {
    id: 'loc-1'
  });
  queryClient.setQueryData(bedKeys.withCrops(USER_ID), []);
  queryClient.setQueryData(bedKeys.withCrops(OTHER_USER_ID), []);
  return queryClient;
}

function isInvalidated(
  queryClient: QueryClient,
  userId: string,
  bedIds: readonly string[]
): boolean | undefined {
  return queryClient.getQueryState(plantInstanceKeys.byBeds(userId, bedIds))
    ?.isInvalidated;
}

function isKeyInvalidated(
  queryClient: QueryClient,
  queryKey: readonly unknown[]
): boolean | undefined {
  return queryClient.getQueryState(queryKey)?.isInvalidated;
}

describe('plantInstanceKeys.byBeds', () => {
  it('sorts the bed ids and drops repeats', () => {
    expect(plantInstanceKeys.byBeds(USER_ID, ['b2', 'b1', 'b2'])).toEqual([
      'plant-instances',
      USER_ID,
      'list',
      { bedIds: ['b1', 'b2'] }
    ]);
  });

  it('hangs from the user lists', () => {
    const key = plantInstanceKeys.byBeds(USER_ID, ['b1']);

    expect(key.slice(0, 3)).toEqual(plantInstanceKeys.lists(USER_ID));
  });
});

describe('plantInstanceKeys.history', () => {
  it('carries the sorted beds and the kind where the bed lists carry them', () => {
    const key = plantInstanceKeys.history(USER_ID, ['b2', 'b1'], 'kept');

    expect(key[plantInstanceKeys.lists('').length]).toEqual({
      bedIds: ['b1', 'b2'],
      kind: 'kept'
    });
    expect(key.slice(0, 3)).toEqual(plantInstanceKeys.lists(USER_ID));
  });

  it('tells apart the two readings of the same beds', () => {
    expect(plantInstanceKeys.history(USER_ID, ['b1'], 'kept')).not.toEqual(
      plantInstanceKeys.history(USER_ID, ['b1'], 'discarded')
    );
  });
});

describe('invalidateBedCrops', () => {
  it('invalidates the history of a changed bed and keeps the others', async () => {
    const queryClient = seededClient();
    const changed = plantInstanceKeys.history(USER_ID, ['b1', 'b2'], 'kept');
    const untouched = plantInstanceKeys.history(USER_ID, ['b3'], 'kept');
    queryClient.setQueryData(changed, []);
    queryClient.setQueryData(untouched, []);

    await invalidateBedCrops(queryClient, USER_ID, ['b1']);

    expect(isKeyInvalidated(queryClient, changed)).toBe(true);
    expect(isKeyInvalidated(queryClient, untouched)).toBe(false);
  });

  it('invalidates the user lists that contain one of the beds', async () => {
    const queryClient = seededClient();

    await invalidateBedCrops(queryClient, USER_ID, ['b1']);

    expect(isInvalidated(queryClient, USER_ID, ['b1', 'b2'])).toBe(true);
    expect(isInvalidated(queryClient, USER_ID, ['b3'])).toBe(false);
    expect(isInvalidated(queryClient, OTHER_USER_ID, ['b1'])).toBe(false);
  });

  it('invalidates every location layout but not the location details', async () => {
    const queryClient = seededClient();

    await invalidateBedCrops(queryClient, USER_ID, ['b1']);

    expect(isKeyInvalidated(queryClient, locationKeys.layout('loc-1'))).toBe(
      true
    );
    expect(isKeyInvalidated(queryClient, locationKeys.layout('loc-2'))).toBe(
      true
    );
    expect(
      isKeyInvalidated(queryClient, locationKeys.detail(USER_ID, 'loc-1'))
    ).toBe(false);
  });

  it('does not invalidate anything for an empty list of beds', async () => {
    const queryClient = seededClient();

    await invalidateBedCrops(queryClient, USER_ID, []);

    expect(isInvalidated(queryClient, USER_ID, ['b1', 'b2'])).toBe(false);
    expect(isKeyInvalidated(queryClient, locationKeys.layout('loc-1'))).toBe(
      false
    );
  });

  it('invalidates the user beds with crops', async () => {
    const queryClient = seededClient();

    await invalidateBedCrops(queryClient, USER_ID, ['b1']);

    expect(isKeyInvalidated(queryClient, bedKeys.withCrops(USER_ID))).toBe(
      true
    );
  });

  it('invalidates the shared location beds with crops', async () => {
    const queryClient = seededClient();
    const sharedBedsKey = [
      ...bedKeys.withCrops(USER_ID),
      { locationId: 'loc-shared' }
    ];
    queryClient.setQueryData(sharedBedsKey, []);

    await invalidateBedCrops(queryClient, USER_ID, ['b1']);

    expect(isKeyInvalidated(queryClient, sharedBedsKey)).toBe(true);
  });

  it('does not invalidate beds with crops of another user', async () => {
    const queryClient = seededClient();

    await invalidateBedCrops(queryClient, USER_ID, ['b1']);

    expect(
      isKeyInvalidated(queryClient, bedKeys.withCrops(OTHER_USER_ID))
    ).toBe(false);
  });

  it('keeps the beds with crops when no bed changed', async () => {
    const queryClient = seededClient();

    await invalidateBedCrops(queryClient, USER_ID, []);

    expect(isKeyInvalidated(queryClient, bedKeys.withCrops(USER_ID))).toBe(
      false
    );
  });
});
