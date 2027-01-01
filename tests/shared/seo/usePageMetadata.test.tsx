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
import { pageDescription } from '../../test-utils/pageDescription';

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

  it('applies the catalog title and description', () => {
    renderAt('/plants');

    expect(document.title).toBe(t('seo.routes.plants.title'));
    expect(pageDescription()).toBe(t('seo.routes.plants.description'));
  });

  it('creates the description when the document has none', () => {
    document.head.innerHTML = '';

    renderAt('/plants');

    expect(pageDescription()).toBe(t('seo.routes.plants.description'));
  });

  it('updates the texts on a private route', async () => {
    const router = renderAt('/plants');

    await act(() => router.navigate('/login'));

    expect(document.title).toBe(t('seo.routes.login.title'));
    expect(pageDescription()).toBe(t('seo.routes.login.description'));
  });

  it('prefers the static creation route over the detail route', () => {
    renderAt('/plants/new');

    expect(document.title).toBe(t('seo.routes.plantCreate.title'));
  });

  it('falls back to the default texts on unknown routes', () => {
    renderAt('/no-existe');

    expect(document.title).toBe(t('seo.routes.home.title'));
    expect(pageDescription()).toBe(t('seo.routes.home.description'));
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
