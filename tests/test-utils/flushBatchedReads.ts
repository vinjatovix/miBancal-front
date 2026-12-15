import { act } from '@testing-library/react';

const BATCHED_READS_SETTLE_MS = 50;

export async function flushBatchedReads(): Promise<void> {
  await act(
    () =>
      new Promise<void>((resolve) => {
        setTimeout(resolve, BATCHED_READS_SETTLE_MS);
      })
  );
}
