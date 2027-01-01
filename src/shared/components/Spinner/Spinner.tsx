import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { useDelayedFlag } from '../../hooks/useDelayedFlag';
import './spinner.css';

const SPINNER_DELAY_MS = 400;

type SpinnerProps = {
  readonly labelKey?: I18nKey;
};

export const Spinner = ({ labelKey = 'common.loading' }: SpinnerProps) => {
  const isVisible = useDelayedFlag(true, SPINNER_DELAY_MS);
  if (!isVisible) return null;
  return (
    <output className="spinner">
      <span className="spinner__ring" aria-hidden="true" />
      <span className="sr-only">{t(labelKey)}</span>
    </output>
  );
};
