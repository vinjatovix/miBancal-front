import { useId, type ReactNode } from 'react';

import { LegalLink } from '../../../components/legal/LegalLink/LegalLink';
import { t } from '../../../i18n/core/t';
import { RichMessage } from '../../../shared/components/RichMessage/RichMessage';
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_OWNER_NAME
} from '../../../shared/legal/legalIdentity';
import './privacyNotice.css';

export function PrivacyNotice(): ReactNode {
  const titleId = useId();

  return (
    <section className="privacy-notice" aria-labelledby={titleId}>
      <details className="privacy-notice__details">
        <summary className="privacy-notice__summary">
          <h2 id={titleId} className="privacy-notice__title">
            {t('consent.privacy_notice.title')}
          </h2>
        </summary>
        <dl className="privacy-notice__list">
          <dt>{t('consent.privacy_notice.controller_label')}</dt>
          <dd>
            {t('consent.privacy_notice.controller_value', {
              owner: LEGAL_OWNER_NAME
            })}
          </dd>

          <dt>{t('consent.privacy_notice.purpose_label')}</dt>
          <dd>{t('consent.privacy_notice.purpose_value')}</dd>

          <dt>{t('consent.privacy_notice.legal_basis_label')}</dt>
          <dd>{t('consent.privacy_notice.legal_basis_value')}</dd>

          <dt>{t('consent.privacy_notice.recipients_label')}</dt>
          <dd>{t('consent.privacy_notice.recipients_value')}</dd>

          <dt>{t('consent.privacy_notice.rights_label')}</dt>
          <dd>
            <RichMessage
              messageKey="consent.privacy_notice.rights_value"
              slots={{
                email: (
                  <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>
                    {LEGAL_CONTACT_EMAIL}
                  </a>
                )
              }}
            />
          </dd>

          <dt>{t('consent.privacy_notice.more_info_label')}</dt>
          <dd>
            <LegalLink documentId="privacyPolicy" openInNewTab>
              {t('consent.links.privacy')}
            </LegalLink>
          </dd>
        </dl>
      </details>
    </section>
  );
}
