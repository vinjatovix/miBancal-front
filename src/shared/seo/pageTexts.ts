import { t } from '../../i18n/core/t';
import { findRouteEntry } from './findRouteEntry';
import { HOME_ROUTE } from './routeCatalog';

export interface PageTexts {
  readonly title: string;
  readonly description: string;
}

export function routePageTexts(pathname: string): PageTexts {
  const { titleKey, descriptionKey } = findRouteEntry(pathname) ?? HOME_ROUTE;
  return { title: t(titleKey), description: t(descriptionKey) };
}

export function applyPageTexts({ title, description }: PageTexts): void {
  document.title = title;
  let meta = document.head.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'description');
    document.head.append(meta);
  }
  meta.setAttribute('content', description);
}
