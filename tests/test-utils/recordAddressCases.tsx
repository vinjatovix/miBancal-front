import type { QueryKey } from '@tanstack/react-query';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { expect, it, type Mock } from 'vitest';

import { ApiError } from '../../src/shared/errors/ApiError';
import { ADMIN_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import { canonicalUrls } from './canonicalUrls';
import { createDeferred } from './createDeferred';
import { createTestQueryClient } from './createTestQueryClient';
import { pageDescription } from './pageDescription';
import { RenderedAddress } from './RenderedAddress';
import { renderWithProviders } from './renderWithProviders';

interface RecordAddressPage<TRecord extends { readonly id: string }> {
  readonly page: ReactNode;
  readonly routePath: string;
  readonly record: TRecord;
  readonly idPath: string;
  readonly primaryPath: string;
  readonly recordName: string;
  readonly recordTitle: string;
  readonly recordDescription: string;
  readonly notFoundTitle: string;
  readonly readRecord: Mock<(key: string) => Promise<TRecord>>;
  readonly readForEdit: Mock<(key: string) => Promise<unknown>>;
  readonly toEditorQueryKey: (key: string) => QueryKey;
}

export function itKeepsOneAddressPerRecord<
  TRecord extends { readonly id: string }
>({
  page,
  routePath,
  record,
  idPath,
  primaryPath,
  recordName,
  recordTitle,
  recordDescription,
  notFoundTitle,
  readRecord,
  readForEdit,
  toEditorQueryKey
}: RecordAddressPage<TRecord>): void {
  const primaryUrl = `https://www.mibancal.app${primaryPath}`;

  function renderById(
    options: Pick<
      NonNullable<Parameters<typeof renderWithProviders>[1]>,
      'initialToken' | 'queryClient'
    > = {}
  ) {
    const { queryClient } = renderWithProviders(
      <>
        {page}
        <RenderedAddress />
      </>,
      { ...options, route: idPath, path: routePath, exits: [] }
    );
    return {
      queryClient,
      address: () => screen.getByTestId('rendered-address').textContent
    };
  }

  it('replaces the id with the slug after a single reading', async () => {
    readRecord.mockImplementation(() => Promise.resolve(record));

    const { address, queryClient } = renderById();
    await waitFor(() => expect(address()).toBe(primaryPath));

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: new RegExp(recordName, 'i')
      })
    ).toBeInTheDocument();
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(readRecord).toHaveBeenCalledExactlyOnceWith(record.id);
    expect(canonicalUrls()).toEqual([primaryUrl]);
  });

  it('describes the page with the texts of the record', async () => {
    readRecord.mockImplementation(() => Promise.resolve(record));

    renderById();

    await waitFor(() => expect(document.title).toBe(recordTitle));
    expect(pageDescription()).toBe(recordDescription);
  });

  it('declares no canonical URL while the record loads', () => {
    readRecord.mockReturnValue(new Promise(() => {}));

    renderById();

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(canonicalUrls()).toEqual([]);
  });

  it('declares no canonical URL when the reading fails', async () => {
    readRecord.mockRejectedValue(new ApiError('Failed', 500));

    const { address } = renderById();

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(canonicalUrls()).toEqual([]);
    expect(address()).toBe(idPath);
  });

  it('declares no canonical URL when the record does not exist', async () => {
    readRecord.mockRejectedValue(new ApiError('Not found', 404));

    const { address } = renderById();

    expect(
      await screen.findByRole('heading', { level: 1, name: notFoundTitle })
    ).toBeInTheDocument();
    expect(canonicalUrls()).toEqual([]);
    expect(address()).toBe(idPath);
  });

  it('reads the data to edit once by the id of the loaded record', async () => {
    const user = userEvent.setup();
    readRecord.mockImplementation(() => Promise.resolve(record));
    const { address } = renderById({ initialToken: ADMIN_TEST_TOKEN });
    await waitFor(() => expect(address()).toBe(primaryPath));

    await user.click(await screen.findByRole('button', { name: 'Editar' }));

    expect(
      await screen.findByRole('button', { name: 'Cancelar' })
    ).toBeInTheDocument();
    expect(readForEdit).toHaveBeenCalledExactlyOnceWith(record.id);
    expect(canonicalUrls()).toEqual([primaryUrl]);
  });

  it.each([
    ['load', 'status', () => new Promise<never>(() => {})],
    ['fail', 'alert', () => Promise.reject(new ApiError('Failed', 500))]
  ] as const)(
    'keeps the canonical URL when the data to edit %s',
    async (_case, role, read) => {
      const user = userEvent.setup();
      readRecord.mockImplementation(() => Promise.resolve(record));
      readForEdit.mockImplementation(read);
      const { address } = renderById({ initialToken: ADMIN_TEST_TOKEN });
      await waitFor(() => expect(address()).toBe(primaryPath));

      await user.click(await screen.findByRole('button', { name: 'Editar' }));

      expect(await screen.findByRole(role)).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Editar' })
      ).not.toBeInTheDocument();
      expect(canonicalUrls()).toEqual([primaryUrl]);
    }
  );

  it('keeps the edition open and the address until it is cancelled', async () => {
    const user = userEvent.setup();
    const reading = createDeferred<TRecord>();
    readRecord.mockReturnValue(reading.promise);
    const queryClient = createTestQueryClient();
    const queryKey = toEditorQueryKey(record.id);
    queryClient.setQueryData(queryKey, record);
    await queryClient.invalidateQueries({ queryKey });
    const { address } = renderById({
      initialToken: ADMIN_TEST_TOKEN,
      queryClient
    });
    await user.click(await screen.findByRole('button', { name: 'Editar' }));

    reading.resolve(record);
    await waitFor(() =>
      expect(queryClient.getQueryState(queryKey)).toMatchObject({
        fetchStatus: 'idle',
        isInvalidated: false
      })
    );

    const cancel = await screen.findByRole('button', { name: 'Cancelar' });
    expect(address()).toBe(idPath);
    expect(canonicalUrls()).toEqual([primaryUrl]);

    await user.click(cancel);

    await waitFor(() => expect(address()).toBe(primaryPath));
    expect(readRecord).toHaveBeenCalledOnce();
  });
}
