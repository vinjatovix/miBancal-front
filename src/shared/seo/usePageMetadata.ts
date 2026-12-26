import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

import { t } from '../../i18n/core/t';
import { findRouteEntry } from './findRouteEntry';
import { HOME_ROUTE } from './routeCatalog';

function setDescription(content: string): void {
  let meta = document.head.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'description');
    document.head.append(meta);
  }
  meta.setAttribute('content', content);
}

export function usePageMetadata(): void {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const texts = findRouteEntry(pathname) ?? HOME_ROUTE;
    document.title = t(texts.titleKey);
    setDescription(t(texts.descriptionKey));
  }, [pathname]);
}
