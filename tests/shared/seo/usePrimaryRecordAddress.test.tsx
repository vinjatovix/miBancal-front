import { act, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  clientWithStoredRecord,
  readRecord,
  TEST_RECORD,
  TEST_RECORD_PATH,
  TEST_RECORD_READ_AT,
  toQueryKey
} from '../../test-utils/primaryRecord';
import { renderRecord } from '../../test-utils/renderPrimaryRecord';

const NEWER_AT = 2_000;

beforeEach(() => {
  readRecord.mockReset().mockResolvedValue(TEST_RECORD);
});

describe('usePrimaryRecordAddress when the address already is the primary one', () => {
  it.each([
    ['an encoded slug', TEST_RECORD_PATH, TEST_RECORD],
    [
      'the id of a record without a slug',
      '/records/record-1',
      { ...TEST_RECORD, slug: undefined }
    ]
  ])('keeps the entry opened by %s', async (_case, path, record) => {
    readRecord.mockResolvedValue(record);

    const { router } = renderRecord(path);
    const { key } = router.state.location;
    await screen.findByText(TEST_RECORD.name);

    expect(router.state.location).toMatchObject({ pathname: path, key });
  });

  it('keeps the address while the record is missing', () => {
    readRecord.mockReturnValue(new Promise(() => {}));

    const { router } = renderRecord('/records/record-1');

    expect(router.state.location.pathname).toBe('/records/record-1');
  });
});

describe('usePrimaryRecordAddress when the record is opened by its id', () => {
  it('replaces the address without reading the record again', async () => {
    const { router, queryClient } = renderRecord({
      pathname: '/records/record-1',
      search: '?x=1',
      hash: '#y',
      state: { from: '/plants' }
    });

    await waitFor(() =>
      expect(router.state.location).toMatchObject({
        pathname: TEST_RECORD_PATH,
        search: '?x=1',
        hash: '#y',
        state: { from: '/plants' }
      })
    );
    expect(screen.getByText(TEST_RECORD.name)).toBeInTheDocument();
    expect(readRecord).toHaveBeenCalledExactlyOnceWith(TEST_RECORD.id);
    expect(queryClient.isFetching()).toBe(0);
  });

  it('keeps the rest of the state when the scroll position is restored', async () => {
    const { router } = renderRecord(
      {
        pathname: '/records/record-1',
        search: '?x=1',
        state: { from: '/plants', restoreScrollY: 300 }
      },
      clientWithStoredRecord()
    );

    await waitFor(() =>
      expect(router.state.location).toMatchObject({
        pathname: TEST_RECORD_PATH,
        search: '?x=1'
      })
    );
    expect(router.state.location.state).toEqual({ from: '/plants' });
  });

  it('keeps the scroll position', async () => {
    const { router } = renderRecord('/records/record-1');

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(TEST_RECORD_PATH)
    );

    expect(router.state.preventScrollReset).toBe(true);
  });

  it('goes back to the previous page', async () => {
    const { router } = renderRecord('/other');
    await act(() => router.navigate('/records/record-1'));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(TEST_RECORD_PATH)
    );

    await act(() => router.navigate(-1));

    expect(router.state.location.pathname).toBe('/other');
  });

  it('copies the record with the time of its last reading', async () => {
    const { router, queryClient } = renderRecord(
      '/records/record-1',
      clientWithStoredRecord()
    );

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(TEST_RECORD_PATH)
    );
    expect(queryClient.getQueryState(toQueryKey('menta ñ'))).toMatchObject({
      data: TEST_RECORD,
      dataUpdatedAt: TEST_RECORD_READ_AT
    });
    expect(readRecord).not.toHaveBeenCalled();
  });

  it('keeps newer data already stored for the primary address', async () => {
    const queryClient = clientWithStoredRecord();
    queryClient.setQueryData(
      toQueryKey('menta ñ'),
      { ...TEST_RECORD, name: 'Menta nueva' },
      { updatedAt: NEWER_AT }
    );

    const { router } = renderRecord('/records/record-1', queryClient);

    expect(await screen.findByText('Menta nueva')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(TEST_RECORD_PATH);
    expect(readRecord).not.toHaveBeenCalled();
  });

  it('shows the updated record after one reading when the stored one was invalidated', async () => {
    const queryClient = clientWithStoredRecord();
    queryClient.setQueryData(
      toQueryKey('menta ñ'),
      { ...TEST_RECORD, name: 'Menta guardada' },
      { updatedAt: NEWER_AT }
    );
    await queryClient.invalidateQueries({
      queryKey: toQueryKey(TEST_RECORD.id)
    });
    readRecord.mockResolvedValue({ ...TEST_RECORD, name: 'Menta actual' });

    const { router } = renderRecord('/records/record-1', queryClient);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(TEST_RECORD_PATH)
    );
    expect(screen.getByText('Menta actual')).toBeInTheDocument();
    expect(readRecord).toHaveBeenCalledOnce();
  });
});
