import { describe, expect, it } from 'vitest';

import { runInSeries } from '../../../src/shared/utils/runInSeries';

describe('runInSeries', () => {
  it('runs each item after the previous one has finished', async () => {
    const events: string[] = [];
    const run = async (item: number): Promise<void> => {
      events.push(`start ${item}`);
      await new Promise((resolve) => setTimeout(resolve, 3 - item));
      events.push(`end ${item}`);
    };

    await runInSeries([1, 2], run);

    expect(events).toEqual(['start 1', 'end 1', 'start 2', 'end 2']);
  });

  it('stops at the first failure and rejects with its error', async () => {
    const started: number[] = [];
    const failure = new Error('boom');
    const run = async (item: number): Promise<void> => {
      started.push(item);
      if (item === 2) throw failure;
    };

    await expect(runInSeries([1, 2, 3], run)).rejects.toBe(failure);
    expect(started).toEqual([1, 2]);
  });

  it('accepts map entries and resolves when there is nothing to run', async () => {
    const seen: string[] = [];
    await runInSeries(new Map([['bed-1', 1]]), async ([key]) => {
      seen.push(key);
    });
    await runInSeries([], async () => undefined);

    expect(seen).toEqual(['bed-1']);
  });
});
