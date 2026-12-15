import { describe, expect, it, vi } from 'vitest';

import {
  readAllInBatches,
  readAllPages,
  toBatchGroups,
  uniqueById
} from '../../src/services/batchRead';

interface Item {
  readonly id: string;
  readonly label?: string;
}

interface Page {
  readonly data: readonly Item[];
  readonly pagination: { readonly totalPages: number };
}

function page(ids: readonly string[], totalPages: number): Page {
  return { data: ids.map((id) => ({ id })), pagination: { totalPages } };
}

function idsFrom(count: number): string[] {
  return Array.from(
    { length: count },
    (_, index) => `id-${String(index).padStart(3, '0')}`
  );
}

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

describe('toBatchGroups', () => {
  it('returns no groups for an empty list', () => {
    expect(toBatchGroups([])).toEqual([]);
  });

  it('drops blank and repeated ids and sorts the rest ascending', () => {
    expect(toBatchGroups(['c', '', 'a', 'c', ' ', 'B', 'b'])).toEqual([
      ['B', 'a', 'b', 'c']
    ]);
  });

  it('splits 150 ids into groups of 100 and 50', () => {
    const groups = toBatchGroups(idsFrom(150));

    expect(groups.map((group) => group.length)).toEqual([100, 50]);
    expect(groups[0][0]).toBe('id-000');
    expect(groups[1][0]).toBe('id-100');
  });

  it('builds the same groups for the same ids in another order', () => {
    const ids = idsFrom(150);

    expect(toBatchGroups([...ids].reverse())).toEqual(toBatchGroups(ids));
  });
});

describe('readAllPages', () => {
  it('reads only the first page when there is one', async () => {
    const readPage = vi.fn(() => Promise.resolve(page(['a'], 1)));

    const items = await readAllPages(readPage);

    expect(readPage).toHaveBeenCalledTimes(1);
    expect(readPage).toHaveBeenCalledWith(1);
    expect(items).toEqual([{ id: 'a' }]);
  });

  it('requests every remaining page before any of them resolves', async () => {
    const second = deferred<Page>();
    const third = deferred<Page>();
    const readPage = vi.fn((pageNumber: number) => {
      if (pageNumber === 1) return Promise.resolve(page(['a'], 3));
      return pageNumber === 2 ? second.promise : third.promise;
    });

    const reading = readAllPages(readPage);
    await vi.waitFor(() => expect(readPage).toHaveBeenCalledTimes(3));
    third.resolve(page(['c'], 3));
    second.resolve(page(['b'], 3));

    expect(readPage.mock.calls.map(([pageNumber]) => pageNumber)).toEqual([
      1, 2, 3
    ]);
    await expect(reading).resolves.toEqual([
      { id: 'a' },
      { id: 'b' },
      { id: 'c' }
    ]);
  });

  it('rejects the whole read when one page fails', async () => {
    const failure = new Error('page 2 failed');
    const readPage = vi.fn((pageNumber: number) => {
      if (pageNumber === 2) return Promise.reject(failure);
      return Promise.resolve(page([`p${pageNumber}`], 3));
    });

    await expect(readAllPages(readPage)).rejects.toBe(failure);
  });
});

describe('uniqueById', () => {
  it('keeps the first item for each id', () => {
    expect(
      uniqueById([
        { id: 'a', label: 'first' },
        { id: 'b' },
        { id: 'a', label: 'second' }
      ])
    ).toEqual([{ id: 'a', label: 'first' }, { id: 'b' }]);
  });
});

describe('readAllInBatches', () => {
  it('does not read anything for an empty list', async () => {
    const readPage = vi.fn();

    await expect(readAllInBatches([], readPage)).resolves.toEqual([]);
    expect(readPage).not.toHaveBeenCalled();
  });

  it('reads every group in parallel and joins them without repeats', async () => {
    const firstGroup = deferred<Page>();
    const readPage = vi.fn((group: readonly string[]) =>
      group[0] === 'id-000'
        ? firstGroup.promise
        : Promise.resolve(page(['id-100', 'shared'], 1))
    );

    const reading = readAllInBatches(idsFrom(150), readPage);
    await vi.waitFor(() => expect(readPage).toHaveBeenCalledTimes(2));
    firstGroup.resolve(page(['id-000', 'shared'], 1));

    expect(readPage.mock.calls.map(([group]) => group.length)).toEqual([
      100, 50
    ]);
    await expect(reading).resolves.toEqual([
      { id: 'id-000' },
      { id: 'shared' },
      { id: 'id-100' }
    ]);
  });

  it('rejects when one group fails', async () => {
    const failure = new Error('group failed');
    const readPage = vi.fn((group: readonly string[]) =>
      group[0] === 'id-100'
        ? Promise.reject(failure)
        : Promise.resolve(page(['id-000'], 1))
    );

    await expect(readAllInBatches(idsFrom(150), readPage)).rejects.toBe(
      failure
    );
  });
});
