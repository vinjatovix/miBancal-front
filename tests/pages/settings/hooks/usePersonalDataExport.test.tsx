import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePersonalDataExport } from '../../../../src/pages/settings/hooks/usePersonalDataExport';
import { exportPersonalData } from '../../../../src/services/users.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { UnexpectedResponseBodyError } from '../../../../src/shared/errors/UnexpectedResponseBodyError';
import { saveBlobAsFile } from '../../../../src/shared/utils/saveBlobAsFile';
import {
  PERSONAL_DATA_EXPORT_FILE,
  holdPersonalDataExport
} from '../../../fixtures/users/personalDataExport';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';
import {
  getUnexpectedErrorReports,
  silenceConsoleError
} from '../../../test-utils/unexpectedErrorReports';

vi.mock('../../../../src/services/users.service', () => ({
  exportPersonalData: vi.fn()
}));

vi.mock('../../../../src/shared/utils/saveBlobAsFile', () => ({
  saveBlobAsFile: vi.fn()
}));

const mockedExportPersonalData = vi.mocked(exportPersonalData);
const mockedSaveBlobAsFile = vi.mocked(saveBlobAsFile);

function renderExportHook(queryClient: QueryClient = createTestQueryClient()) {
  const rendered = renderHook(() => usePersonalDataExport(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  });
  return { queryClient, ...rendered };
}

type ExportHookResult = ReturnType<typeof renderExportHook>['result'];

async function requestAndFail(result: ExportHookResult, error: unknown) {
  const pending = holdPersonalDataExport(mockedExportPersonalData);
  act(() => result.current.requestExport());
  await waitFor(() => expect(result.current.isPreparing).toBe(true));
  await act(async () => pending.reject(error));
  await waitFor(() => expect(result.current.isPreparing).toBe(false));
}

describe('usePersonalDataExport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedExportPersonalData.mockResolvedValue(PERSONAL_DATA_EXPORT_FILE);
  });

  it('requests the export with an abort signal and saves the received file', async () => {
    const { result } = renderExportHook();

    act(() => result.current.requestExport());

    await waitFor(() => expect(mockedSaveBlobAsFile).toHaveBeenCalledOnce());
    expect(mockedExportPersonalData).toHaveBeenCalledExactlyOnceWith(
      expect.any(AbortSignal)
    );
    expect(mockedSaveBlobAsFile).toHaveBeenCalledExactlyOnceWith(
      PERSONAL_DATA_EXPORT_FILE.blob,
      PERSONAL_DATA_EXPORT_FILE.fileName
    );
  });

  it('marks the export as preparing until it settles', async () => {
    const pending = holdPersonalDataExport(mockedExportPersonalData);
    const { result } = renderExportHook();

    act(() => result.current.requestExport());

    await waitFor(() => expect(result.current.isPreparing).toBe(true));
    await act(async () => pending.resolve(PERSONAL_DATA_EXPORT_FILE));
    await waitFor(() => expect(result.current.isPreparing).toBe(false));
  });

  it('keeps the file out of the mutation cache', async () => {
    const { result, queryClient } = renderExportHook();

    act(() => result.current.requestExport());

    await waitFor(() => expect(mockedSaveBlobAsFile).toHaveBeenCalledOnce());
    const mutations = queryClient.getMutationCache().getAll();
    expect(mutations).toHaveLength(1);
    expect(mutations[0]?.state).toMatchObject({
      status: 'success',
      data: undefined
    });
  });

  it('sends a single request when asked twice in the same tick', async () => {
    const { result } = renderExportHook();

    act(() => {
      result.current.requestExport();
      result.current.requestExport();
    });

    await waitFor(() => expect(mockedSaveBlobAsFile).toHaveBeenCalledOnce());
    expect(mockedExportPersonalData).toHaveBeenCalledOnce();
  });

  it('shares the progress with every place that offers the copy', async () => {
    const pending = holdPersonalDataExport(mockedExportPersonalData);
    const { result, queryClient } = renderExportHook();
    const { result: other } = renderExportHook(queryClient);
    act(() => result.current.requestExport());
    await waitFor(() => expect(other.current.isPreparing).toBe(true));

    act(() => other.current.requestExport());

    expect(mockedExportPersonalData).toHaveBeenCalledOnce();
    await act(async () => pending.resolve(PERSONAL_DATA_EXPORT_FILE));
    await waitFor(() => expect(other.current.isPreparing).toBe(false));
  });

  it('sends a new request when asked again after finishing', async () => {
    const { result } = renderExportHook();
    act(() => result.current.requestExport());
    await waitFor(() => expect(mockedSaveBlobAsFile).toHaveBeenCalledOnce());

    act(() => result.current.requestExport());

    await waitFor(() => expect(mockedSaveBlobAsFile).toHaveBeenCalledTimes(2));
    expect(mockedExportPersonalData).toHaveBeenCalledTimes(2);
  });

  it('runs the success callback given to requestExport', async () => {
    const onSuccess = vi.fn();
    const { result } = renderExportHook();

    act(() => result.current.requestExport({ onSuccess }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  });

  it('aborts on unmount and neither saves nor calls back', async () => {
    const pending = holdPersonalDataExport(mockedExportPersonalData);
    const onSuccess = vi.fn();
    const { result, unmount } = renderExportHook();
    act(() => result.current.requestExport({ onSuccess }));
    await waitFor(() =>
      expect(mockedExportPersonalData).toHaveBeenCalledOnce()
    );
    const signal = mockedExportPersonalData.mock.calls[0]?.[0];

    unmount();
    await act(async () => pending.resolve(PERSONAL_DATA_EXPORT_FILE));

    expect(signal?.aborted).toBe(true);
    expect(mockedSaveBlobAsFile).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  describe('when the export fails', () => {
    beforeEach(() => {
      silenceConsoleError();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('shows the error without saving', async () => {
      mockedExportPersonalData.mockRejectedValueOnce(
        new ApiError('Export failed', 500)
      );
      const { result } = renderExportHook();

      act(() => result.current.requestExport());

      await waitFor(() => expect(result.current.showError).toBe(true));
      expect(mockedExportPersonalData).toHaveBeenCalledOnce();
      expect(mockedSaveBlobAsFile).not.toHaveBeenCalled();
    });

    it('accepts a new request after a failure', async () => {
      mockedExportPersonalData.mockRejectedValueOnce(
        new ApiError('Export failed', 500)
      );
      const { result } = renderExportHook();
      act(() => result.current.requestExport());
      await waitFor(() => expect(result.current.showError).toBe(true));

      act(() => result.current.requestExport());

      await waitFor(() => expect(mockedSaveBlobAsFile).toHaveBeenCalledOnce());
      expect(mockedExportPersonalData).toHaveBeenCalledTimes(2);
    });

    it('clears the previous error as soon as a new attempt starts', async () => {
      mockedExportPersonalData.mockRejectedValueOnce(
        new ApiError('Export failed', 500)
      );
      const { result } = renderExportHook();
      act(() => result.current.requestExport());
      await waitFor(() => expect(result.current.showError).toBe(true));
      holdPersonalDataExport(mockedExportPersonalData);

      act(() => result.current.requestExport());

      await waitFor(() => expect(result.current.isPreparing).toBe(true));
      expect(result.current.showError).toBe(false);
    });

    it('hides the error of a 401', async () => {
      const { result } = renderExportHook();

      await requestAndFail(result, new ApiError('Unauthorized', 401));

      expect(result.current.showError).toBe(false);
    });

    it.each([
      ['a server error', new ApiError('Export failed', 500), 1],
      ['an invalid body', new UnexpectedResponseBodyError(), 1],
      ['a network failure', new NetworkError(new TypeError('offline')), 0],
      ['a 401', new ApiError('Unauthorized', 401), 0]
    ])('reports %s only when unexpected', async (_, error, reports) => {
      const consoleError = silenceConsoleError();
      const { result } = renderExportHook();

      await requestAndFail(result, error);

      expect(getUnexpectedErrorReports(consoleError)).toHaveLength(reports);
    });
  });
});
