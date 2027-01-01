import type { ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/legalChange';
import Button from '../../../shared/components/Button/Button';
import { RichMessage } from '../../../shared/components/RichMessage/RichMessage';
import { LegalLink } from '../LegalLink/LegalLink';
import { useLegalChangeNotice } from './useLegalChangeNotice';
import './legalChangeNotice.css';

interface LegalChangeNoticeProps {
  readonly accountId: string;
}

const PRIVACY_LINK = <LegalLink documentId="privacyPolicy" openInNewTab />;
const TERMS_LINK = <LegalLink documentId="termsOfUse" openInNewTab />;

interface TermsChangeProps {
  readonly isPolicyPending: boolean;
}

function TermsChange({ isPolicyPending }: TermsChangeProps): ReactNode {
  return (
    <>
      <RichMessage
        messageKey="legal_change.changed"
        slots={{ privacy: PRIVACY_LINK, terms: TERMS_LINK }}
      />{' '}
      {t('legal_change.dates')}
      {isPolicyPending && ` ${t('legal_change.policy')}`}
    </>
  );
}

function focusMainContent(): void {
  const main = document.querySelector('main');
  if (!main) return;

  main.tabIndex = -1;
  main.addEventListener('blur', () => main.removeAttribute('tabindex'), {
    once: true
  });
  main.focus({ preventScroll: true });
}

export default function LegalChangeNotice({
  accountId
}: LegalChangeNoticeProps): ReactNode {
  const { pending, close } = useLegalChangeNotice(accountId);

  const closeAndKeepFocus = () => {
    close();
    focusMainContent();
  };

  if (!pending.terms && !pending.privacy) {
    return null;
  }

  return (
    <aside className="legal-change-notice" aria-label={t('legal_change.label')}>
      <p className="legal-change-notice__message">
        {pending.terms ? (
          <TermsChange isPolicyPending={pending.privacy} />
        ) : (
          <RichMessage
            messageKey="legal_change.policy_link"
            slots={{ privacy: PRIVACY_LINK }}
          />
        )}
      </p>
      <Button variant="primary" onClick={closeAndKeepFocus}>
        {t('legal_change.close')}
      </Button>
    </aside>
  );
}
