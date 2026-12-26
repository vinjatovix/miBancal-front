import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createDeferred } from '../../test-utils/createDeferred';
import {
  clientWithStoredRecord,
  readRecord,
  TEST_RECORD,
  TEST_RECORD_PATH,
  toQueryKey,
  type TestRecord
} from '../../test-utils/primaryRecord';
import { renderRecord } from '../../test-utils/renderPrimaryRecord';

beforeEach(() => {
  readRecord.mockReset().mockResolvedValue(TEST_RECORD);
});

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('usePrimaryRecordAddress when the record is out of date', () => {
  async function invalidatedClient() {
    const queryClient = clientWithStoredRecord();
    await queryClient.invalidateQueries({
      queryKey: toQueryKey(TEST_RECORD.id)
    });
    return queryClient;
  }

  it('waits for the reading in progress', async () => {
    const reading = createDeferred<TestRecord>();
    readRecord.mockReturnValue(reading.promise);
    const { router } = renderRecord(
      '/records/record-1',
      await invalidatedClient()
    );
    expect(await screen.findByText(TEST_RECORD.name)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/records/record-1');

    reading.resolve(TEST_RECORD);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(TEST_RECORD_PATH)
    );
  });

  it('waits for a good reading after a failed one', async () => {
    readRecord.mockRejectedValueOnce(new Error('Failed'));
    const queryClient = await invalidatedClient();
    const { router } = renderRecord('/records/record-1', queryClient);
    await waitFor(() =>
      expect(
        queryClient.getQueryState(toQueryKey(TEST_RECORD.id))?.status
      ).toBe('error')
    );
    expect(screen.getByText(TEST_RECORD.name)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/records/record-1');

    await act(() => queryClient.refetchQueries());

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(TEST_RECORD_PATH)
    );
  });

  it('waits for the connection to come back', async () => {
    onlineManager.setOnline(false);
    const queryClient = await invalidatedClient();
    const { router } = renderRecord('/records/record-1', queryClient);
    await waitFor(() =>
      expect(
        queryClient.getQueryState(toQueryKey(TEST_RECORD.id))?.fetchStatus
      ).toBe('paused')
    );
    expect(router.state.location.pathname).toBe('/records/record-1');

    act(() => onlineManager.setOnline(true));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(TEST_RECORD_PATH)
    );
  });
});

describe('usePrimaryRecordAddress while the record is being edited', () => {
  it('replaces the address when the editing ends', async () => {
    const user = userEvent.setup();
    const { router } = renderRecord(
      '/records/record-1',
      clientWithStoredRecord(),
      true
    );
    expect(await screen.findByText(TEST_RECORD.name)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/records/record-1');

    await user.click(screen.getByRole('button', { name: 'Terminar' }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(TEST_RECORD_PATH)
    );
  });
});
