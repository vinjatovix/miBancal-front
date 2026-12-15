import { describe, expect, it, vi } from 'vitest';

import { persistPerBed } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { BatchRequestError } from '../../../../../src/shared/errors/BatchRequestError';

interface Item {
  readonly id: string;
}

function buildItems(prefix: string, count: number): readonly Item[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${prefix}-${index}`
  }));
}

describe('persistPerBed', () => {
  it('persists each bed with up to 1000 items in one request', async () => {
    const persist = vi.fn().mockResolvedValue(undefined);
    const onPersisted = vi.fn();
    const itemsByBed = new Map([
      ['bed-a', buildItems('a', 1000)],
      ['bed-b', buildItems('b', 3)]
    ]);

    await persistPerBed(itemsByBed, persist, onPersisted);

    expect(
      persist.mock.calls.map(([items, bedId]) => [items.length, bedId])
    ).toEqual([
      [1000, 'bed-a'],
      [3, 'bed-b']
    ]);
    expect(onPersisted).toHaveBeenCalledTimes(2);
  });

  it('splits a bed with 1001 items into two requests for the same bed', async () => {
    const persist = vi.fn().mockResolvedValue(undefined);
    const onPersisted = vi.fn();

    await persistPerBed(
      new Map([['bed-a', buildItems('a', 1001)]]),
      persist,
      onPersisted
    );

    expect(
      persist.mock.calls.map(([items, bedId]) => [items.length, bedId])
    ).toEqual([
      [1000, 'bed-a'],
      [1, 'bed-a']
    ]);
    expect(onPersisted.mock.calls.map(([items]) => items.length)).toEqual([
      1000, 1
    ]);
  });

  it('reports the failed request ids and stops processing beds', async () => {
    const conflict = new ApiError('Spatial conflict', 409);
    const persist = vi
      .fn()
      .mockRejectedValueOnce(conflict)
      .mockResolvedValue(undefined);
    const onPersisted = vi.fn();

    const failure = persistPerBed(
      new Map([
        ['bed-a', buildItems('a', 2)],
        ['bed-b', buildItems('b', 1)]
      ]),
      persist,
      onPersisted
    );

    await expect(failure).rejects.toBeInstanceOf(BatchRequestError);
    await expect(failure).rejects.toMatchObject({
      cause: conflict,
      itemIds: ['a-0', 'a-1']
    });
    expect(persist).toHaveBeenCalledTimes(1);
    expect(onPersisted).not.toHaveBeenCalled();
  });
});
