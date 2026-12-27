import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';
import {
  SIGN_OUT_EVERYWHERE_FAILURES,
  useSignOutEverywhere,
  type SignOutEverywhereFailure
} from '../../hooks/useSignOutEverywhere';
import './signOutEverywhere.css';

const FAILURE_MESSAGE_KEYS = {
  [SIGN_OUT_EVERYWHERE_FAILURES.nothingClosed]:
    'settings.sign_out_all.nothing_closed',
  [SIGN_OUT_EVERYWHERE_FAILURES.unconfirmed]:
    'settings.sign_out_all.unconfirmed'
} as const satisfies Record<SignOutEverywhereFailure, string>;

export default function SignOutEverywhere() {
  const { isSigningOut, signOutEverywhere, failure } = useSignOutEverywhere();
  const descriptionId = useId();

  return (
    <div className="sign-out-everywhere">
      <p id={descriptionId} className="settings-section-description">
        {t('settings.sign_out_all.description')}
      </p>
      <Button
        variant="secondary"
        className="sign-out-everywhere__action"
        aria-busy={isSigningOut || undefined}
        aria-disabled={isSigningOut || undefined}
        aria-describedby={descriptionId}
        onClick={signOutEverywhere}
      >
        {isSigningOut ? (
          <>
            <span aria-hidden="true">
              <Spinner />
            </span>
            {t('settings.sign_out_all.loading')}
          </>
        ) : (
          t('settings.sign_out_all.action')
        )}
      </Button>
      <output className="sr-only">
        {isSigningOut ? t('settings.sign_out_all.loading') : null}
      </output>
      {failure && (
        <p role="alert" className="sign-out-everywhere__error">
          {t(FAILURE_MESSAGE_KEYS[failure])}
        </p>
      )}
    </div>
  );
}
