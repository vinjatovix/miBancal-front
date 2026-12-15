import { useEffect, useRef } from 'react';

import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import { toastActions } from '../../../../shared/toast/useToast';

export interface UseWeatherErrorToastParams {
  readonly isError: boolean;
  readonly error: unknown;
  readonly hasData: boolean;
  readonly fallbackKey: I18nKey;
}

export function useWeatherErrorToast({
  isError,
  error,
  hasData,
  fallbackKey
}: UseWeatherErrorToastParams): void {
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (isError && hasData && !notifiedRef.current) {
      notifiedRef.current = true;
      toastActions.showErrorToast(error, t(fallbackKey));
    }
    if (!isError) {
      notifiedRef.current = false;
    }
  }, [isError, hasData, error, fallbackKey]);
}
