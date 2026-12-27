import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { t } from '../../i18n/core/t';
import { CanonicalLink } from './CanonicalLink';
import { applyPageTexts, routePageTexts } from './pageTexts';
import { summarizeDescription } from './summarizeDescription';

interface RecordMetadataProps {
  readonly path: string;
  readonly name: string;
  readonly description: string | null | undefined;
}

export function RecordMetadata({
  path,
  name,
  description
}: RecordMetadataProps) {
  const { pathname } = useLocation();
  const title = t('seo.record.title', { name });
  const summary = summarizeDescription(description ?? '');

  useEffect(() => {
    const routeTexts = routePageTexts(pathname);
    applyPageTexts({
      title,
      description: summary || routeTexts.description
    });

    return () => {
      if (document.title === title) applyPageTexts(routeTexts);
    };
  }, [pathname, title, summary]);

  return <CanonicalLink path={path} />;
}
