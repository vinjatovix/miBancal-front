import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { t } from '../../../i18n/core/t';
import {
  LEGAL_DOCUMENTS,
  type LegalDocumentId
} from '../../../shared/legal/legalDocuments';

interface LegalLinkProps {
  readonly documentId: LegalDocumentId;
  readonly openInNewTab?: boolean;
  readonly children?: ReactNode;
  readonly className?: string;
}

export function LegalLink({
  documentId,
  openInNewTab = false,
  children,
  className
}: LegalLinkProps): ReactNode {
  const document = LEGAL_DOCUMENTS.find((doc) => doc.id === documentId);
  if (!document) {
    return null;
  }

  const content = children ?? t(document.labelKey);

  if (openInNewTab) {
    return (
      <Link
        to={document.path}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {content} <span className="sr-only">{t('legal.new_tab')}</span>
      </Link>
    );
  }

  return (
    <Link to={document.path} className={className}>
      {content}
    </Link>
  );
}
