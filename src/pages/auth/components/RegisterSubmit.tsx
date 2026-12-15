import type { ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import './registerSubmit.css';

interface RegisterSubmitProps {
  readonly showHint: boolean;
  readonly disabled: boolean;
}

export function RegisterSubmit({
  showHint,
  disabled
}: RegisterSubmitProps): ReactNode {
  return (
    <div className="register-submit">
      <output
        id="register-submit-hint"
        className="auth-field-hint register-submit__hint"
      >
        {showHint ? t('consent.acceptance.submit_hint') : ''}
      </output>
      <button
        type="submit"
        className="auth-submit-button"
        disabled={disabled}
        aria-describedby="register-submit-hint"
      >
        {t('auth.register_submit')}
      </button>
    </div>
  );
}
