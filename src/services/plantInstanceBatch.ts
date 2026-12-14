import { ApiError } from '../shared/errors/ApiError';
import { BatchRequestError } from '../shared/errors/BatchRequestError';
import { runInSeries } from '../shared/utils/runInSeries';

const PLANT_INSTANCE_BATCH_MAX_ITEMS = 1000;

const PAYLOAD_TOO_LARGE_STATUS = 413;

type BatchSend<T> = (part: readonly T[]) => Promise<void>;
type BatchSent<T> = (part: readonly T[]) => void;
type GroupKeyFn<T> = (item: T) => string | undefined;

function chunk<T>(items: readonly T[], size: number): readonly T[][] {
  const parts: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    parts.push(items.slice(start, start + size));
  }
  return parts;
}

function isPayloadTooLarge(error: unknown): boolean {
  return error instanceof ApiError && error.status === PAYLOAD_TOO_LARGE_STATUS;
}

function sameGroup<T>(a: T, b: T, groupKey?: GroupKeyFn<T>): boolean {
  if (!groupKey) return false;
  const keyA = groupKey(a);
  const keyB = groupKey(b);
  return Boolean(keyA && keyB && keyA === keyB);
}

function findSplitIndex<T>(
  part: readonly T[],
  groupKey?: GroupKeyFn<T>
): number | null {
  const target = Math.ceil(part.length / 2);
  if (!groupKey) return target;

  const boundaries: number[] = [];
  for (let i = 1; i < part.length; i += 1) {
    if (!sameGroup(part[i - 1], part[i], groupKey)) {
      boundaries.push(i);
    }
  }

  if (boundaries.length === 0) {
    return null;
  }

  let best = boundaries[0];
  let bestDist = Math.abs(best - target);
  for (let idx = 1; idx < boundaries.length; idx += 1) {
    const candidate = boundaries[idx];
    const dist = Math.abs(candidate - target);
    if (dist < bestDist) {
      best = candidate;
      bestDist = dist;
    }
  }

  return best;
}

function chunkByGroup<T>(
  items: readonly T[],
  maxSize: number,
  groupKey?: GroupKeyFn<T>
): readonly T[][] {
  if (!groupKey || items.length <= maxSize) {
    return chunk(items, maxSize);
  }
  const parts: T[][] = [];
  let start = 0;
  while (start < items.length) {
    if (start + maxSize >= items.length) {
      parts.push(items.slice(start));
      break;
    }
    let end = start + maxSize;
    while (end > start && sameGroup(items[end - 1], items[end], groupKey)) {
      end -= 1;
    }
    if (end === start) {
      end = start + maxSize;
      while (
        end < items.length &&
        sameGroup(items[end - 1], items[end], groupKey)
      ) {
        end += 1;
      }
    }
    parts.push(items.slice(start, end));
    start = end;
  }
  return parts;
}

async function sendPart<T extends { readonly id: string }>(
  part: readonly T[],
  send: BatchSend<T>,
  onSent: BatchSent<T>,
  groupKey?: GroupKeyFn<T>
): Promise<void> {
  try {
    await send(part);
  } catch (error) {
    if (part.length > 1 && isPayloadTooLarge(error)) {
      const splitIndex = findSplitIndex(part, groupKey);
      if (splitIndex !== null) {
        await sendPart(part.slice(0, splitIndex), send, onSent, groupKey);
        await sendPart(part.slice(splitIndex), send, onSent, groupKey);
        return;
      }
    }
    throw new BatchRequestError(
      error,
      part.map((item) => item.id)
    );
  }
  onSent(part);
}

export async function sendPlantInstanceBatch<T extends { readonly id: string }>(
  items: readonly T[],
  send: BatchSend<T>,
  onSent: BatchSent<T>,
  groupKey?: GroupKeyFn<T>
): Promise<void> {
  await runInSeries(
    chunkByGroup(items, PLANT_INSTANCE_BATCH_MAX_ITEMS, groupKey),
    (part) => sendPart(part, send, onSent, groupKey)
  );
}
