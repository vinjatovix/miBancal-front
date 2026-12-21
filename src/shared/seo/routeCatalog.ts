import type { I18nKey } from '../../i18n/core/types.ts';
import type { seoMessages } from '../../i18n/messages/seo.ts';

export type RouteIndexing = 'public' | 'private' | 'devOnly';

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

export const HOME_ROUTE = route('/', 'home', 'public', true);

export const ROUTE_CATALOG: readonly RouteCatalogEntry[] = [
  HOME_ROUTE,
  route('/plants', 'plants', 'public', true),
  route('/families', 'families', 'public', true),
  route('/anomalies', 'anomalies', 'public', true),
  route('/garden-inputs', 'gardenInputs', 'public', true),
  route('/plant-relations', 'plantRelations', 'public', true),
  route('/legal', 'legal', 'public', true),
  route('/privacidad', 'privacy', 'public', true),
  route('/terminos', 'terms', 'public', true),
  route('/plants/:slug', 'plantDetail', 'public'),
  route('/families/:id', 'familyDetail', 'public'),
  route('/anomalies/:slug', 'anomalyDetail', 'public'),
  route('/garden-inputs/:slug', 'gardenInputDetail', 'public'),
  route('/plants/new', 'plantCreate', 'private'),
  route('/families/new', 'familyCreate', 'private'),
  route('/anomalies/new', 'anomalyCreate', 'private'),
  route('/garden-inputs/new', 'gardenInputCreate', 'private'),
  route('/login', 'login', 'private'),
  route('/register', 'register', 'private'),
  route('/activate', 'activate', 'private'),
  route('/forgot-password', 'forgotPassword', 'private'),
  route('/reset-password', 'resetPassword', 'private'),
  route('/auth/github/callback', 'githubCallback', 'private'),
  route('/locations', 'locations', 'private'),
  route('/locations/:id/layout', 'locationLayout', 'private'),
  route('/journal', 'journal', 'private'),
  route('/reminders', 'journal', 'private'),
  route('/cultivation-log', 'journal', 'private'),
  route('/seeds', 'seeds', 'private'),
  route('/settings', 'settings', 'private'),
  route('/settings/locations', 'settingsLocations', 'private'),
  route('/admin', 'admin', 'private'),
  route('/offline', 'offline', 'private'),
  route('/dev/design-system', 'designSystem', 'devOnly')
];
