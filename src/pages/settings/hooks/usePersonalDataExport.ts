import { useMutation } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';

import { exportPersonalData } from '../../../services/users.service';
import { saveBlobAsFile } from '../../../shared/utils/saveBlobAsFile';
import {
  reportExportFailure,
  shouldShowExportError
} from './personalDataExportErrors';

interface RequestExportCallbacks {
  readonly onSuccess?: () => void;
}

async function downloadPersonalData(signal: AbortSignal): Promise<void> {
  const file = await exportPersonalData(signal);
  if (signal.aborted) return;
  saveBlobAsFile(file.blob, file.fileName);
}

export function usePersonalDataExport() {
  const controllerRef = useRef<AbortController | null>(null);
  const isRunningRef = useRef(false);

  const mutation = useMutation({
    mutationFn: downloadPersonalData,
    gcTime: 0,
    retry: false,
    onError: reportExportFailure,
    onSettled: () => {
      isRunningRef.current = false;
    }
  });

  useEffect(() => () => controllerRef.current?.abort(), []);

  const { mutate } = mutation;
  const requestExport = useCallback(
    (callbacks?: RequestExportCallbacks) => {
      if (isRunningRef.current) return;
      isRunningRef.current = true;
      const controller = new AbortController();
      controllerRef.current = controller;
      mutate(controller.signal, { onSuccess: callbacks?.onSuccess });
    },
    [mutate]
  );

  const showError = mutation.isError && shouldShowExportError(mutation.error);

  return { isPreparing: mutation.isPending, requestExport, showError };
}
