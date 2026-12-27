import { act, cleanup, render } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';

import { t } from '../../../src/i18n/core/t';
import { RecordMetadata } from '../../../src/shared/seo/RecordMetadata';
import { usePageMetadata } from '../../../src/shared/seo/usePageMetadata';
import { canonicalUrls } from '../../test-utils/canonicalUrls';
import { pageDescription } from '../../test-utils/pageDescription';

function Layout() {
  usePageMetadata();
  return <Outlet />;
}

function renderRecord(description?: string) {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          { path: '/plants', element: null },
          {
            path: '/plants/:slug',
            element: (
              <RecordMetadata
                path="/plants/menta"
                name="Menta"
                description={description}
              />
            )
          }
        ]
      }
    ],
    { initialEntries: ['/plants/menta-id'] }
  );
  return { router, ...render(<RouterProvider router={router} />) };
}

describe('RecordMetadata', () => {
  afterEach(() => {
    cleanup();
    document.head.innerHTML = '';
  });

  it('replaces the texts of the route with those of the record', () => {
    renderRecord('Planta aromática.');

    expect(document.title).toBe('Menta · MiBancal');
    expect(pageDescription()).toBe('Planta aromática.');
    expect(canonicalUrls()).toEqual(['https://www.mibancal.app/plants/menta']);
  });

  it('keeps the texts of the record when its address changes', async () => {
    const { router } = renderRecord('Planta aromática.');

    await act(() => router.navigate('/plants/menta', { replace: true }));

    expect(document.title).toBe('Menta · MiBancal');
    expect(pageDescription()).toBe('Planta aromática.');
  });

  it('keeps the description of the route when the record has none', () => {
    renderRecord();

    expect(document.title).toBe('Menta · MiBancal');
    expect(pageDescription()).toBe(t('seo.routes.plantDetail.description'));
  });

  it('leaves the texts of the next route after leaving the record', async () => {
    const { router } = renderRecord('Planta aromática.');

    await act(() => router.navigate('/plants'));

    expect(document.title).toBe(t('seo.routes.plants.title'));
    expect(pageDescription()).toBe(t('seo.routes.plants.description'));
  });

  it('recovers the texts of the route when the record goes away', () => {
    const { unmount } = renderRecord('Planta aromática.');

    unmount();

    expect(document.title).toBe(t('seo.routes.plantDetail.title'));
    expect(pageDescription()).toBe(t('seo.routes.plantDetail.description'));
  });
});
