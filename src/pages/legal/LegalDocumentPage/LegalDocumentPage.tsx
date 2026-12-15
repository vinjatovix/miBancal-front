import { useMemo, type ReactNode } from 'react';

import { LegalDocumentContent } from '../../../components/legal/LegalDocumentContent/LegalDocumentContent';
import { t } from '../../../i18n/core/t';
import { useDocumentTitle } from '../../../shared/hooks/useDocumentTitle';
import type { LegalDocument } from '../../../shared/legal/legalDocuments';
import { parseMarkdownBlocks } from '../../../shared/utils/markdown/parseMarkdownBlocks';
import './legalDocumentPage.css';

interface LegalDocumentPageProps {
  readonly document: LegalDocument;
  readonly source: string;
}

export default function LegalDocumentPage({
  document,
  source
}: LegalDocumentPageProps): ReactNode {
  const blocks = useMemo(() => parseMarkdownBlocks(source), [source]);
  const docTitle = t(document.labelKey);
  const pageTitle = t('legal.page_title', { document: docTitle });

  useDocumentTitle(pageTitle);

  return (
    <article className="legal-page">
      <LegalDocumentContent blocks={blocks} />
    </article>
  );
}
