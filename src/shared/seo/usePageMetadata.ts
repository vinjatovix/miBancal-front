import { useLayoutEffect } from 'react';
import { matchRoutes, useLocation } from 'react-router-dom';

import { t } from '../../i18n/core/t';
import { toCanonicalUrl } from './canonicalUrl';
import {
  HOME_ROUTE,
  ROUTE_CATALOG,
  type RouteCatalogEntry
} from './routeCatalog';

const CATALOG_ROUTES = ROUTE_CATALOG.map(({ pattern }) => ({ path: pattern }));

function findEntry(pathname: string): RouteCatalogEntry | undefined {
  const path = matchRoutes(CATALOG_ROUTES, pathname)?.at(-1)?.route.path;
  return ROUTE_CATALOG.find((entry) => entry.pattern === path);
}

function setDescription(content: string): void {
  let meta = document.head.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'description');
    document.head.append(meta);
  }
  meta.setAttribute('content', content);
}

function setCanonical(href: string | null): void {
  const link = document.head.querySelector('link[rel="canonical"]');
  if (href === null) {
    link?.remove();
    return;
  }
  const canonical = link ?? document.createElement('link');
  canonical.setAttribute('rel', 'canonical');
  canonical.setAttribute('href', href);
  if (!link) {
    document.head.append(canonical);
  }
}

export function usePageMetadata(): void {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const entry = findEntry(pathname);
    const texts = entry ?? HOME_ROUTE;
    document.title = t(texts.titleKey);
    setDescription(t(texts.descriptionKey));
    setCanonical(
      entry?.indexing === 'public' ? toCanonicalUrl(pathname) : null
    );
  }, [pathname]);
}
