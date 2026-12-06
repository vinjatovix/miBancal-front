import { useEffect, useState } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import './spinner.css';

const SPINNER_DELAY_MS = 400;

type SpinnerProps = {
  readonly labelKey?: I18nKey;
};

function useDelayedVisibility(delayMs: number): boolean {
  const [isVisible, setIsVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return isVisible;
}

export const Spinner = ({ labelKey = 'common.loading' }: SpinnerProps) => {
  const isVisible = useDelayedVisibility(SPINNER_DELAY_MS);
  if (!isVisible) return null;
  return (
    <output className="spinner">
      <span className="spinner__ring" aria-hidden="true" />
      <span className="sr-only">{t(labelKey)}</span>
    </output>
  );
};
