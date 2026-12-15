import { describe, expect, it, vi } from 'vitest';
import { sendPlantInstanceBatch } from '../../src/services/plantInstanceBatch';
import { ApiError } from '../../src/shared/errors/ApiError';
import { BatchRequestError } from '../../src/shared/errors/BatchRequestError';

interface Item {
  readonly id: string;
}

function buildItems(count: number): readonly Item[] {
  return Array.from({ length: count }, (_, index) => ({ id: `item-${index}` }));
}

function ids(part: readonly Item[]): readonly string[] {
  return part.map((item) => item.id);
}

function tooLarge(): ApiError {
  return new ApiError('Request body too large', 413, {
    body: 'Exceeds the request body size limit'
  });
}

async function captureError(promise: Promise<void>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the batch to fail');
}

describe('sendPlantInstanceBatch', () => {
  it('does not send an empty batch', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const onSent = vi.fn();

    await sendPlantInstanceBatch([], send, onSent);

    expect(send).not.toHaveBeenCalled();
    expect(onSent).not.toHaveBeenCalled();
  });

  it('sends 1000 items in a single request', async () => {
    const items = buildItems(1000);
    const send = vi.fn().mockResolvedValue(undefined);
    const onSent = vi.fn();

    await sendPlantInstanceBatch(items, send, onSent);

    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toHaveLength(1000);
    expect(onSent).toHaveBeenCalledWith(send.mock.calls[0][0]);
  });

  it('splits 1001 items into 1000 and 1 in order', async () => {
    const items = buildItems(1001);
    const send = vi.fn().mockResolvedValue(undefined);
    const onSent = vi.fn();

    await sendPlantInstanceBatch(items, send, onSent);

    expect(send.mock.calls.map(([part]) => part.length)).toEqual([1000, 1]);
    expect(ids(send.mock.calls[1][0])).toEqual(['item-1000']);
    expect(onSent.mock.calls.map(([part]) => part.length)).toEqual([1000, 1]);
  });

  it('splits a request in halves after a 413', async () => {
    const items = buildItems(4);
    const send = vi
      .fn()
      .mockRejectedValueOnce(tooLarge())
      .mockResolvedValue(undefined);
    const onSent = vi.fn();

    await sendPlantInstanceBatch(items, send, onSent);

    expect(send.mock.calls.map(([part]) => ids(part))).toEqual([
      ['item-0', 'item-1', 'item-2', 'item-3'],
      ['item-0', 'item-1'],
      ['item-2', 'item-3']
    ]);
    expect(onSent.mock.calls.map(([part]) => ids(part))).toEqual([
      ['item-0', 'item-1'],
      ['item-2', 'item-3']
    ]);
  });

  it('keeps splitting after a 413 down to single items', async () => {
    const items = buildItems(3);
    const send = vi.fn(async (part: readonly Item[]) => {
      if (part.length > 1) throw tooLarge();
    });
    const onSent = vi.fn();

    await sendPlantInstanceBatch(items, send, onSent);

    expect(onSent.mock.calls.map(([part]) => ids(part))).toEqual([
      ['item-0'],
      ['item-1'],
      ['item-2']
    ]);
  });

  it('fails with the item id when a single item is too large', async () => {
    const cause = tooLarge();
    const send = vi.fn().mockRejectedValue(cause);

    const error = await captureError(
      sendPlantInstanceBatch(buildItems(1), send, vi.fn())
    );

    expect(error).toBeInstanceOf(BatchRequestError);
    expect((error as BatchRequestError).cause).toBe(cause);
    expect((error as BatchRequestError).itemIds).toEqual(['item-0']);
  });

  it('stops at the first failed request and reports its item ids', async () => {
    const conflict = new ApiError('Spatial conflict', 409, {
      conflictType: 'internal'
    });
    const send = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(conflict)
      .mockResolvedValue(undefined);
    const onSent = vi.fn();

    const error = await captureError(
      sendPlantInstanceBatch(buildItems(2001), send, onSent)
    );

    expect(send).toHaveBeenCalledTimes(2);
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(onSent.mock.calls[0][0]).toHaveLength(1000);
    expect((error as BatchRequestError).cause).toBe(conflict);
    expect((error as BatchRequestError).itemIds).toEqual(
      ids(buildItems(2000).slice(1000))
    );
  });

  it('does not wrap a failure from a split half twice', async () => {
    const conflict = new ApiError('Spatial conflict', 409);
    const send = vi
      .fn()
      .mockRejectedValueOnce(tooLarge())
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(conflict);

    const error = await captureError(
      sendPlantInstanceBatch(buildItems(4), send, vi.fn())
    );

    expect((error as BatchRequestError).cause).toBe(conflict);
    expect((error as BatchRequestError).itemIds).toEqual(['item-2', 'item-3']);
  });

  describe('with groupKey', () => {
    interface HoleItem extends Item {
      readonly holeId?: string;
    }

    const byHole = (item: HoleItem) => item.holeId;

    it('does not split a hole across the 1000-item chunk boundary', async () => {
      const items: HoleItem[] = Array.from({ length: 1002 }, (_, i) => ({
        id: `item-${i}`
      }));
      items[998] = { id: 'item-998', holeId: 'hole-near-boundary' };
      items[999] = { id: 'item-999', holeId: 'hole-near-boundary' };
      items[1000] = { id: 'item-1000', holeId: 'hole-near-boundary' };

      const send = vi.fn().mockResolvedValue(undefined);
      await sendPlantInstanceBatch(items, send, vi.fn(), byHole);

      expect(send).toHaveBeenCalledTimes(2);
      const firstChunkIds = ids(send.mock.calls[0][0]);
      const secondChunkIds = ids(send.mock.calls[1][0]);
      expect(firstChunkIds).not.toContain('item-1000');
      expect(firstChunkIds).not.toContain('item-999');
      expect(firstChunkIds).not.toContain('item-998');
      expect(secondChunkIds).toContain('item-998');
      expect(secondChunkIds).toContain('item-999');
      expect(secondChunkIds).toContain('item-1000');
    });

    it('never splits a hole across two requests on 413', async () => {
      const items: readonly HoleItem[] = [
        { id: 'h1-a', holeId: 'hole-1' },
        { id: 'h1-b', holeId: 'hole-1' },
        { id: 'h2-a', holeId: 'hole-2' },
        { id: 'h2-b', holeId: 'hole-2' }
      ];
      const send = vi
        .fn()
        .mockRejectedValueOnce(tooLarge())
        .mockResolvedValue(undefined);
      const onSent = vi.fn();

      await sendPlantInstanceBatch(items, send, onSent, byHole);

      expect(send.mock.calls.map(([part]) => ids(part))).toEqual([
        ['h1-a', 'h1-b', 'h2-a', 'h2-b'],
        ['h1-a', 'h1-b'],
        ['h2-a', 'h2-b']
      ]);
    });

    it('splits at nearest group boundary when midpoint falls inside a hole', async () => {
      const items: readonly HoleItem[] = [
        { id: 'h1-a', holeId: 'hole-1' },
        { id: 'h1-b', holeId: 'hole-1' },
        { id: 'h1-c', holeId: 'hole-1' },
        { id: 'h2-a', holeId: 'hole-2' }
      ];
      const send = vi
        .fn()
        .mockRejectedValueOnce(tooLarge())
        .mockResolvedValue(undefined);
      const onSent = vi.fn();

      await sendPlantInstanceBatch(items, send, onSent, byHole);

      expect(send.mock.calls.map(([part]) => ids(part))).toEqual([
        ['h1-a', 'h1-b', 'h1-c', 'h2-a'],
        ['h1-a', 'h1-b', 'h1-c'],
        ['h2-a']
      ]);
    });

    it('fails when a single hole receives 413 and cannot be split further', async () => {
      const items: readonly HoleItem[] = [
        { id: 'h1-a', holeId: 'hole-1' },
        { id: 'h1-b', holeId: 'hole-1' },
        { id: 'h1-c', holeId: 'hole-1' }
      ];
      const cause = tooLarge();
      const send = vi.fn().mockRejectedValue(cause);

      const error = await captureError(
        sendPlantInstanceBatch(items, send, vi.fn(), byHole)
      );

      expect(error).toBeInstanceOf(BatchRequestError);
      expect((error as BatchRequestError).cause).toBe(cause);
      expect((error as BatchRequestError).itemIds).toEqual([
        'h1-a',
        'h1-b',
        'h1-c'
      ]);
    });
  });
});
