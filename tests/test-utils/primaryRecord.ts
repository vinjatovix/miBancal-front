import { vi } from 'vitest';

import { createTestQueryClient } from './createTestQueryClient';

export interface TestRecord {
  readonly id: string;
  readonly slug?: string;
  readonly name: string;
}

export const TEST_RECORD: TestRecord = {
  id: 'record-1',
  slug: 'menta ñ',
  name: 'Menta'
};
export const TEST_RECORD_PATH = '/records/menta%20%C3%B1';
export const TEST_RECORD_READ_AT = 1_000;

export const readRecord = vi.fn<(key: string) => Promise<TestRecord>>();
export const toQueryKey = (key: string) => ['records', key];

export function clientWithStoredRecord() {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(toQueryKey(TEST_RECORD.id), TEST_RECORD, {
    updatedAt: TEST_RECORD_READ_AT
  });
  return queryClient;
}
