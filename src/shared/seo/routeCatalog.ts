import type { I18nKey } from '../../i18n/core/types.ts';
import type { seoMessages } from '../../i18n/messages/seo.ts';

export const ROUTE_INDEXING = {
  public: 'public',
  private: 'private',
  devOnly: 'devOnly'
} as const;

export type RouteIndexing =
  (typeof ROUTE_INDEXING)[keyof typeof ROUTE_INDEXING];

type SeoRouteId = keyof (typeof seoMessages)['seo']['routes'];

export interface RouteCatalogEntry {
  readonly pattern: string;
  readonly indexing: RouteIndexing;
  readonly inSitemap: boolean;
  readonly titleKey: I18nKey;
  readonly descriptionKey: I18nKey;
}

function route(
  pattern: string,
  id: SeoRouteId,
  indexing: RouteIndexing,
  inSitemap = false
): RouteCatalogEntry {
  return {
    pattern,
    indexing,
    inSitemap,
    titleKey: `seo.routes.${id}.title`,
    descriptionKey: `seo.routes.${id}.description`
  };
}

export const HOME_ROUTE = route('/', 'home', ROUTE_INDEXING.public, true);

export const ROUTE_CATALOG: readonly RouteCatalogEntry[] = [
  HOME_ROUTE,
  route('/plants', 'plants', ROUTE_INDEXING.public, true),
  route('/families', 'families', ROUTE_INDEXING.public, true),
  route('/anomalies', 'anomalies', ROUTE_INDEXING.public, true),
  route('/garden-inputs', 'gardenInputs', ROUTE_INDEXING.public, true),
  route('/plant-relations', 'plantRelations', ROUTE_INDEXING.public, true),
  route('/legal', 'legal', ROUTE_INDEXING.public, true),
  route('/privacidad', 'privacy', ROUTE_INDEXING.public, true),
  route('/terminos', 'terms', ROUTE_INDEXING.public, true),
  route('/plants/:slug', 'plantDetail', ROUTE_INDEXING.public),
  route('/families/:id', 'familyDetail', ROUTE_INDEXING.public),
  route('/anomalies/:slug', 'anomalyDetail', ROUTE_INDEXING.public),
  route('/garden-inputs/:slug', 'gardenInputDetail', ROUTE_INDEXING.public),
  route('/plants/new', 'plantCreate', ROUTE_INDEXING.private),
  route('/families/new', 'familyCreate', ROUTE_INDEXING.private),
  route('/anomalies/new', 'anomalyCreate', ROUTE_INDEXING.private),
  route('/garden-inputs/new', 'gardenInputCreate', ROUTE_INDEXING.private),
  route('/login', 'login', ROUTE_INDEXING.private),
  route('/register', 'register', ROUTE_INDEXING.private),
  route('/activate', 'activate', ROUTE_INDEXING.private),
  route('/forgot-password', 'forgotPassword', ROUTE_INDEXING.private),
  route('/reset-password', 'resetPassword', ROUTE_INDEXING.private),
  route('/auth/github/callback', 'githubCallback', ROUTE_INDEXING.private),
  route('/locations', 'locations', ROUTE_INDEXING.private),
  route('/locations/:id/layout', 'locationLayout', ROUTE_INDEXING.private),
  route('/locations/:id/sharing', 'locationSharing', ROUTE_INDEXING.private),
  route('/invitations', 'invitations', ROUTE_INDEXING.private),
  route('/journal', 'journal', ROUTE_INDEXING.private),
  route('/reminders', 'journal', ROUTE_INDEXING.private),
  route('/cultivation-log', 'journal', ROUTE_INDEXING.private),
  route('/seeds', 'seeds', ROUTE_INDEXING.private),
  route('/settings', 'settings', ROUTE_INDEXING.private),
  route('/settings/locations', 'settingsLocations', ROUTE_INDEXING.private),
  route('/admin', 'admin', ROUTE_INDEXING.private),
  route('/offline', 'offline', ROUTE_INDEXING.private),
  route('/dev/design-system', 'designSystem', ROUTE_INDEXING.devOnly)
];
