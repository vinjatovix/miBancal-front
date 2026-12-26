import { act, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { RouteCanonicalLink } from '../../../src/shared/seo/RouteCanonicalLink';
import { canonicalUrls } from '../../test-utils/canonicalUrls';

function renderAt(path: string) {
  const router = createMemoryRouter(
    [{ path: '*', element: <RouteCanonicalLink /> }],
    { initialEntries: [path] }
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('RouteCanonicalLink', () => {
  it.each([
    ['the home page with its slash', '/', 'https://www.mibancal.app/'],
    ['a public page', '/plants', 'https://www.mibancal.app/plants'],
    [
      'only the lowercased path',
      '/Plants/?utm_source=x#top',
      'https://www.mibancal.app/plants'
    ]
  ])('declares %s', (_case, path, expected) => {
    renderAt(path);

    expect(canonicalUrls()).toEqual([expected]);
  });

  it.each([
    ['a route with parameters', '/plants/tomate'],
    ['a creation route', '/plants/new'],
    ['a private route', '/login'],
    ['an unknown route', '/no-existe']
  ])('declares nothing on %s', (_case, path) => {
    renderAt(path);

    expect(canonicalUrls()).toEqual([]);
  });

  it('follows the navigation between routes', async () => {
    const router = renderAt('/plants');

    await act(() => router.navigate('/families'));
    expect(canonicalUrls()).toEqual(['https://www.mibancal.app/families']);

    await act(() => router.navigate('/login'));
    expect(canonicalUrls()).toEqual([]);
  });
});
