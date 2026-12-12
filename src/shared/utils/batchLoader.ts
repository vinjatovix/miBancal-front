import { compareIds } from './sortedUniqueIds';

export interface BatchLoader<TArg, TValue> {
  load(key: string, arg: TArg): Promise<TValue | null>;
}

type LoadBatch<TArg, TValue> = (
  entries: ReadonlyMap<string, TArg>
) => Promise<ReadonlyMap<string, TValue>>;

interface PendingLoad<TArg, TValue> {
  readonly arg: TArg;
  readonly promise: Promise<TValue | null>;
  readonly resolve: (value: TValue | null) => void;
  readonly reject: (reason: unknown) => void;
}

function scheduleOnNextMacrotask(flush: () => void): void {
  setTimeout(flush, 0);
}

function createPendingLoad<TArg, TValue>(arg: TArg): PendingLoad<TArg, TValue> {
  let resolve: (value: TValue | null) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<TValue | null>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { arg, promise, resolve, reject };
}

function settleBatch<TArg, TValue>(
  batch: ReadonlyMap<string, PendingLoad<TArg, TValue>>,
  loadBatch: LoadBatch<TArg, TValue>
): void {
  const entries = new Map(
    [...batch]
      .sort(([left], [right]) => compareIds(left, right))
      .map(([key, pending]) => [key, pending.arg])
  );
  Promise.resolve(entries)
    .then(loadBatch)
    .then(
      (values) => {
        for (const [key, pending] of batch) {
          pending.resolve(values.get(key) ?? null);
        }
      },
      (error: unknown) => {
        for (const pending of batch.values()) pending.reject(error);
      }
    );
}

export function createBatchLoader<TArg, TValue>(
  loadBatch: LoadBatch<TArg, TValue>,
  schedule: (flush: () => void) => void = scheduleOnNextMacrotask
): BatchLoader<TArg, TValue> {
  let batch = new Map<string, PendingLoad<TArg, TValue>>();

  function flush(): void {
    const current = batch;
    batch = new Map();
    settleBatch(current, loadBatch);
  }

  return {
    load(key, arg) {
      const existing = batch.get(key);
      if (existing) return existing.promise;
      if (batch.size === 0) schedule(flush);
      const pending = createPendingLoad<TArg, TValue>(arg);
      batch.set(key, pending);
      return pending.promise;
    }
  };
}
