import { matchRoutes } from 'react-router-dom';

import { ROUTE_CATALOG, type RouteCatalogEntry } from './routeCatalog';

const CATALOG_ROUTES = ROUTE_CATALOG.map(({ pattern }) => ({ path: pattern }));

export function findRouteEntry(
  pathname: string
): RouteCatalogEntry | undefined {
  const path = matchRoutes(CATALOG_ROUTES, pathname)?.at(-1)?.route.path;
  return ROUTE_CATALOG.find((entry) => entry.pattern === path);
}
