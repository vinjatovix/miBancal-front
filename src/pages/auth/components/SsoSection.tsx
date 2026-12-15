import { useEffect, useId, useRef, type ReactNode } from 'react';

import { LegalLink } from '../../../components/legal/LegalLink/LegalLink';
import { GITHUB_CLIENT_ID, GOOGLE_CLIENT_ID } from '../../../config/env';
import { t } from '../../../i18n/core/t';
import { RichMessage } from '../../../shared/components/RichMessage/RichMessage';
import { useToast } from '../../../shared/toast/useToast';
import GitHubAuthButton from './GitHubAuthButton';
import GoogleAuthButton from './GoogleAuthButton';
import '../ssoButtons.css';

interface SsoSectionProps {
  readonly onGoogleCredential: (idToken: string) => Promise<void>;
  readonly disabled: boolean;
  readonly beforeGroup?: ReactNode;
}

export function SsoSection({
  onGoogleCredential,
  disabled,
  beforeGroup
}: SsoSectionProps): ReactNode {
  const hasSso = Boolean(GOOGLE_CLIENT_ID || GITHUB_CLIENT_ID);
  const { dismissAll } = useToast();
  const ssoButtonsRef = useRef<HTMLDivElement>(null);
  const legendId = useId();

  useEffect(() => {
    const node = ssoButtonsRef.current;
    if (!node) return;
    const handleInteract = (): void => dismissAll();
    node.addEventListener('click', handleInteract);
    return () => node.removeEventListener('click', handleInteract);
  }, [dismissAll]);

  if (!hasSso) {
    return null;
  }

  return (
    <>
      <div className="auth-sso-separator">
        <span>{t('auth.sso_separator')}</span>
      </div>
      {beforeGroup}
      <fieldset
        className="auth-sso"
        aria-label={t('consent.sso.group_label')}
        aria-describedby={legendId}
      >
        <p id={legendId} className="auth-sso-legend">
          <RichMessage
            messageKey="consent.sso.legend"
            slots={{
              terms: (
                <LegalLink documentId="termsOfUse" openInNewTab>
                  {t('consent.links.terms')}
                </LegalLink>
              ),
              privacy: (
                <LegalLink documentId="privacyPolicy" openInNewTab>
                  {t('consent.links.privacy')}
                </LegalLink>
              )
            }}
          />
        </p>
        <div ref={ssoButtonsRef} className="auth-sso-buttons">
          <GoogleAuthButton
            onCredential={onGoogleCredential}
            disabled={disabled}
          />
          <GitHubAuthButton disabled={disabled} />
        </div>
      </fieldset>
    </>
  );
}
