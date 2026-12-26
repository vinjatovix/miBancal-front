import {
  useIsMutating,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';

import { exportPersonalData } from '../../../services/users.service';
import { saveBlobAsFile } from '../../../shared/utils/saveBlobAsFile';
import {
  reportExportFailure,
  shouldShowExportError
} from './personalDataExportErrors';

const PERSONAL_DATA_EXPORT_KEY = ['personal-data-export'] as const;

interface RequestExportCallbacks {
  readonly onSuccess?: () => void;
}

async function downloadPersonalData(signal: AbortSignal): Promise<void> {
  const file = await exportPersonalData(signal);
  if (signal.aborted) return;
  saveBlobAsFile(file.blob, file.fileName);
}

export function useIsExportInProgress(): boolean {
  return useIsMutating({ mutationKey: PERSONAL_DATA_EXPORT_KEY }) > 0;
}

export function usePersonalDataExport() {
  const queryClient = useQueryClient();
  const isPreparing = useIsExportInProgress();
  const controllerRef = useRef<AbortController | null>(null);

  const mutation = useMutation({
    mutationKey: PERSONAL_DATA_EXPORT_KEY,
    mutationFn: downloadPersonalData,
    gcTime: 0,
    retry: false,
    onError: reportExportFailure
  });

  useEffect(() => () => controllerRef.current?.abort(), []);

  const { mutate } = mutation;
  const requestExport = useCallback(
    (callbacks?: RequestExportCallbacks) => {
      const exportsInProgress = queryClient.isMutating({
        mutationKey: PERSONAL_DATA_EXPORT_KEY
      });
      if (exportsInProgress > 0) return;
      const controller = new AbortController();
      controllerRef.current = controller;
      mutate(controller.signal, { onSuccess: callbacks?.onSuccess });
    },
    [mutate, queryClient]
  );

  const showError = mutation.isError && shouldShowExportError(mutation.error);

  return { isPreparing, requestExport, showError };
}
