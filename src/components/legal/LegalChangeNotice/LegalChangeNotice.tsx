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
  const { isClosed, close } = useLegalChangeNotice(accountId);

  const closeAndKeepFocus = () => {
    close();
    focusMainContent();
  };

  if (isClosed) {
    return null;
  }

  return (
    <aside className="legal-change-notice" aria-label={t('legal_change.label')}>
      <p className="legal-change-notice__message">
        <RichMessage
          messageKey="legal_change.changed"
          slots={{
            privacy: <LegalLink documentId="privacyPolicy" openInNewTab />,
            terms: <LegalLink documentId="termsOfUse" openInNewTab />
          }}
        />{' '}
        {t('legal_change.dates')}
      </p>
      <Button variant="primary" onClick={closeAndKeepFocus}>
        {t('legal_change.close')}
      </Button>
    </aside>
  );
}
