import { afterEach, describe, expect, it, vi } from 'vitest';

import { createBatchLoader } from '../../../src/shared/utils/batchLoader';

type LoadBatch = (
  entries: ReadonlyMap<string, number>
) => Promise<ReadonlyMap<string, string>>;

function manualSchedule() {
  const flushes: Array<() => void> = [];
  return {
    schedule: (flush: () => void) => {
      flushes.push(flush);
    },
    runNext: () => flushes.shift()?.(),
    pending: () => flushes.length
  };
}

function echoBatch(): ReturnType<typeof vi.fn<LoadBatch>> {
  return vi.fn<LoadBatch>((entries) =>
    Promise.resolve(
      new Map([...entries].map(([key, arg]) => [key, `${key}:${arg}`]))
    )
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe('createBatchLoader', () => {
  it('joins every load before the flush into one batch with sorted keys', async () => {
    const scheduler = manualSchedule();
    const loadBatch = echoBatch();
    const loader = createBatchLoader(loadBatch, scheduler.schedule);

    const loads = [
      loader.load('c', 3),
      loader.load('a', 1),
      loader.load('b', 2)
    ];
    scheduler.runNext();

    await expect(Promise.all(loads)).resolves.toEqual(['c:3', 'a:1', 'b:2']);
    expect(loadBatch).toHaveBeenCalledTimes(1);
    expect([...loadBatch.mock.calls[0][0]]).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3]
    ]);
  });

  it('schedules one flush per batch', () => {
    const scheduler = manualSchedule();
    const loader = createBatchLoader(echoBatch(), scheduler.schedule);

    void loader.load('a', 1);
    void loader.load('b', 2);

    expect(scheduler.pending()).toBe(1);
  });

  it('shares the promise of a key repeated in the same batch', async () => {
    const scheduler = manualSchedule();
    const loadBatch = echoBatch();
    const loader = createBatchLoader(loadBatch, scheduler.schedule);

    const first = loader.load('a', 1);
    const repeated = loader.load('a', 9);
    scheduler.runNext();

    expect(repeated).toBe(first);
    await expect(repeated).resolves.toBe('a:1');
    expect([...loadBatch.mock.calls[0][0].keys()]).toEqual(['a']);
  });

  it('resolves null for a key missing from the batch result', async () => {
    const scheduler = manualSchedule();
    const loader = createBatchLoader<number, string>(
      () => Promise.resolve(new Map([['a', 'found']])),
      scheduler.schedule
    );

    const found = loader.load('a', 1);
    const missing = loader.load('b', 2);
    scheduler.runNext();

    await expect(found).resolves.toBe('found');
    await expect(missing).resolves.toBeNull();
  });

  it('rejects every promise of the batch when the batch fails', async () => {
    const scheduler = manualSchedule();
    const failure = new Error('batch failed');
    const loader = createBatchLoader<number, string>(
      () => Promise.reject(failure),
      scheduler.schedule
    );

    const first = loader.load('a', 1);
    const second = loader.load('b', 2);
    scheduler.runNext();

    await expect(first).rejects.toBe(failure);
    await expect(second).rejects.toBe(failure);
  });

  it('rejects the batch when loading throws synchronously', async () => {
    const scheduler = manualSchedule();
    const failure = new Error('sync failure');
    const loader = createBatchLoader<number, string>(() => {
      throw failure;
    }, scheduler.schedule);

    const load = loader.load('a', 1);
    scheduler.runNext();

    await expect(load).rejects.toBe(failure);
  });

  it('starts a new batch for loads made after a flush', async () => {
    const scheduler = manualSchedule();
    const loadBatch = echoBatch();
    const loader = createBatchLoader(loadBatch, scheduler.schedule);

    const first = loader.load('a', 1);
    scheduler.runNext();
    const second = loader.load('a', 2);
    scheduler.runNext();

    await expect(first).resolves.toBe('a:1');
    await expect(second).resolves.toBe('a:2');
    expect(loadBatch).toHaveBeenCalledTimes(2);
  });

  it('flushes on the next macrotask by default', async () => {
    vi.useFakeTimers();
    const loadBatch = echoBatch();
    const loader = createBatchLoader(loadBatch);

    const first = loader.load('b', 2);
    const second = loader.load('a', 1);
    expect(loadBatch).not.toHaveBeenCalled();
    await vi.runAllTimersAsync();

    await expect(Promise.all([first, second])).resolves.toEqual(['b:2', 'a:1']);
    expect(loadBatch).toHaveBeenCalledTimes(1);
  });
});
