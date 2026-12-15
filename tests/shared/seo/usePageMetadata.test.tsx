import { act, render } from '@testing-library/react';
import {
  createMemoryRouter,
  Outlet,
  RouterProvider,
  type RouteObject
} from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { t } from '../../../src/i18n/core/t';
import { useDocumentTitle } from '../../../src/shared/hooks/useDocumentTitle';
import { usePageMetadata } from '../../../src/shared/seo/usePageMetadata';

const PRIVACY_TITLE = 'Política de privacidad';

function Layout() {
  usePageMetadata();
  return <Outlet />;
}

function PrivacyPage() {
  useDocumentTitle(PRIVACY_TITLE);
  return null;
}

const ROUTES: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: null },
      { path: '/plants', element: null },
      { path: '/plants/new', element: null },
      { path: '/plants/:slug', element: null },
      { path: '/login', element: null },
      { path: '/privacidad', element: <PrivacyPage /> },
      { path: '*', element: null }
    ]
  }
];

function renderAt(path: string) {
  const router = createMemoryRouter(ROUTES, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

function canonicalLinks(): HTMLLinkElement[] {
  return [
    ...document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]')
  ];
}

function description(): string | null {
  return (
    document.head
      .querySelector('meta[name="description"]')
      ?.getAttribute('content') ?? null
  );
}

describe('usePageMetadata', () => {
  beforeEach(() => {
    document.title = 'MiBancal';
    const meta = document.createElement('meta');
    meta.name = 'description';
    meta.content = 'Descripción por defecto';
    document.head.append(meta);
  });

  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('applies the catalog title, description and canonical URL', () => {
    renderAt('/plants');

    expect(document.title).toBe(t('seo.routes.plants.title'));
    expect(description()).toBe(t('seo.routes.plants.description'));
    expect(canonicalLinks()).toHaveLength(1);
    expect(canonicalLinks()[0]).toHaveAttribute(
      'href',
      'https://www.mibancal.app/plants'
    );
  });

  it('updates the single canonical URL when moving between public routes', async () => {
    const router = renderAt('/plants');

    await act(() => router.navigate('/plants/tomate'));

    expect(canonicalLinks()).toHaveLength(1);
    expect(canonicalLinks()[0]).toHaveAttribute(
      'href',
      'https://www.mibancal.app/plants/tomate'
    );
  });

  it('creates the description when the document has none', () => {
    document.head.innerHTML = '';

    renderAt('/plants');

    expect(description()).toBe(t('seo.routes.plants.description'));
  });

  it('builds the canonical URL from the lowercased pathname only', () => {
    renderAt('/Plants/Tomate?utm_source=x');

    expect(canonicalLinks()[0]).toHaveAttribute(
      'href',
      'https://www.mibancal.app/plants/tomate'
    );
  });

  it('keeps the trailing slash for the home page', () => {
    renderAt('/');

    expect(canonicalLinks()[0]).toHaveAttribute(
      'href',
      'https://www.mibancal.app/'
    );
  });

  it('removes the canonical URL and updates the texts on a private route', async () => {
    const router = renderAt('/plants');

    await act(() => router.navigate('/login'));

    expect(canonicalLinks()).toHaveLength(0);
    expect(document.title).toBe(t('seo.routes.login.title'));
    expect(description()).toBe(t('seo.routes.login.description'));
  });

  it('prefers the static creation route over the detail route', () => {
    renderAt('/plants/new');

    expect(document.title).toBe(t('seo.routes.plantCreate.title'));
    expect(canonicalLinks()).toHaveLength(0);
  });

  it('falls back to the default texts without a canonical URL on unknown routes', () => {
    renderAt('/no-existe');

    expect(document.title).toBe(t('seo.routes.home.title'));
    expect(description()).toBe(t('seo.routes.home.description'));
    expect(canonicalLinks()).toHaveLength(0);
  });

  it('lets a page override the title', () => {
    renderAt('/privacidad');

    expect(document.title).toBe(PRIVACY_TITLE);
  });

  it('applies the next route title after leaving a page that overrode it', async () => {
    const router = renderAt('/privacidad');

    await act(() => router.navigate('/plants'));

    expect(document.title).toBe(t('seo.routes.plants.title'));
  });
});
