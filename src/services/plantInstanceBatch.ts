import { ApiError } from '../shared/errors/ApiError';
import { BatchRequestError } from '../shared/errors/BatchRequestError';
import { runInSeries } from '../shared/utils/runInSeries';

const PLANT_INSTANCE_BATCH_MAX_ITEMS = 1000;

const PAYLOAD_TOO_LARGE_STATUS = 413;

type BatchSend<T> = (part: readonly T[]) => Promise<void>;
type BatchSent<T> = (part: readonly T[]) => void;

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

async function sendPart<T extends { readonly id: string }>(
  part: readonly T[],
  send: BatchSend<T>,
  onSent: BatchSent<T>
): Promise<void> {
  try {
    await send(part);
  } catch (error) {
    if (part.length > 1 && isPayloadTooLarge(error)) {
      const middle = Math.ceil(part.length / 2);
      await sendPart(part.slice(0, middle), send, onSent);
      await sendPart(part.slice(middle), send, onSent);
      return;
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
  onSent: BatchSent<T>
): Promise<void> {
  await runInSeries(chunk(items, PLANT_INSTANCE_BATCH_MAX_ITEMS), (part) =>
    sendPart(part, send, onSent)
  );
}
