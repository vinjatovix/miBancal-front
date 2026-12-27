import type { RouteObject } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { createRoutes } from '../../../src/app/router';
import { t } from '../../../src/i18n/core/t';
import {
  ROUTE_CATALOG,
  type RouteIndexing
} from '../../../src/shared/seo/routeCatalog';

function collectPaths(routeObjects: RouteObject[]): string[] {
  return routeObjects.flatMap((route) => [
    ...(route.path && route.path !== '*' ? [route.path] : []),
    ...collectPaths(route.children ?? [])
  ]);
}

function sorted(values: readonly string[]): string[] {
  return [...values].sort((first, second) => first.localeCompare(second));
}

function patternsWith(indexing: RouteIndexing): string[] {
  return sorted(
    ROUTE_CATALOG.filter((entry) => entry.indexing === indexing).map(
      (entry) => entry.pattern
    )
  );
}

const PUBLIC_PATTERNS = [
  '/',
  '/plants',
  '/plants/:slug',
  '/families',
  '/families/:id',
  '/anomalies',
  '/anomalies/:slug',
  '/garden-inputs',
  '/garden-inputs/:slug',
  '/plant-relations',
  '/legal',
  '/privacidad',
  '/terminos'
];

const SITEMAP_PATTERNS = [
  '/',
  '/plants',
  '/families',
  '/anomalies',
  '/garden-inputs',
  '/plant-relations',
  '/legal',
  '/privacidad',
  '/terminos'
];

describe('ROUTE_CATALOG', () => {
  const patterns = ROUTE_CATALOG.map((entry) => entry.pattern);

  it('classifies exactly the routes declared by the router', () => {
    const routerPaths = collectPaths(createRoutes(true, true));

    expect(sorted(patterns)).toEqual(sorted([...new Set(routerPaths)]));
  });

  it('leaves out the old beds list and detail routes', () => {
    expect(patterns).not.toContain('/beds');
    expect(patterns).not.toContain('/beds/:id');
  });

  it('declares every pattern once', () => {
    expect(new Set(patterns).size).toBe(patterns.length);
  });

  it('only lists public routes without parameters in the sitemap', () => {
    const invalid = ROUTE_CATALOG.filter(
      (entry) =>
        entry.inSitemap &&
        (entry.indexing !== 'public' || entry.pattern.includes(':'))
    );

    expect(invalid).toEqual([]);
  });

  it('marks the expected routes as public', () => {
    expect(patternsWith('public')).toEqual(sorted(PUBLIC_PATTERNS));
  });

  it('marks only the design system as development only', () => {
    expect(patternsWith('devOnly')).toEqual(['/dev/design-system']);
  });

  it('marks every other route as private', () => {
    const others = ROUTE_CATALOG.filter(
      (entry) =>
        !PUBLIC_PATTERNS.includes(entry.pattern) &&
        entry.pattern !== '/dev/design-system'
    );

    expect(others.every((entry) => entry.indexing === 'private')).toBe(true);
  });

  it('includes exactly the expected routes in the sitemap', () => {
    const sitemap = ROUTE_CATALOG.filter((entry) => entry.inSitemap).map(
      (entry) => entry.pattern
    );

    expect(sitemap).toEqual(SITEMAP_PATTERNS);
  });

  it.each(ROUTE_CATALOG.map((entry) => [entry.pattern, entry]))(
    'declares a translated title and description for %s',
    (_, entry) => {
      for (const key of [entry.titleKey, entry.descriptionKey]) {
        const text = t(key);

        expect(text.trim()).not.toBe('');
        expect(text).not.toBe(key);
      }
    }
  );
});

describe('journal routes', () => {
  it.each(['/journal', '/reminders', '/cultivation-log'])(
    'serves %s as a private route titled as the journal',
    (pattern) => {
      const entry = ROUTE_CATALOG.find(
        (candidate) => candidate.pattern === pattern
      );

      expect(entry?.indexing).toBe('private');
      expect(entry?.titleKey).toBe('seo.routes.journal.title');
      expect(entry && t(entry.titleKey)).toBe('Diario · MiBancal');
    }
  );
});
