import type { ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import { LEGAL_DOCUMENTS } from '../../../shared/legal/legalDocuments';
import { LegalLink } from '../LegalLink/LegalLink';
import './legalLinks.css';

interface LegalLinksProps {
  readonly openInNewTab?: boolean;
}

export function LegalLinks({
  openInNewTab = false
}: LegalLinksProps): ReactNode {
  return (
    <nav aria-label={t('legal.nav.links_label')} className="legal-links">
      <ul className="legal-links__list">
        {LEGAL_DOCUMENTS.map((doc) => (
          <li key={doc.id}>
            <LegalLink documentId={doc.id} openInNewTab={openInNewTab} />
          </li>
        ))}
      </ul>
    </nav>
  );
}
