import { useLocation } from 'react-router-dom';

import { CanonicalLink } from './CanonicalLink';
import { findRouteEntry } from './findRouteEntry';
import { ROUTE_INDEXING, type RouteCatalogEntry } from './routeCatalog';

function isPublicPage({ indexing, pattern }: RouteCatalogEntry): boolean {
  return indexing === ROUTE_INDEXING.public && !pattern.includes(':');
}

export function RouteCanonicalLink() {
  const entry = findRouteEntry(useLocation().pathname);

  return entry && isPublicPage(entry) ? (
    <CanonicalLink path={entry.pattern} />
  ) : null;
}
