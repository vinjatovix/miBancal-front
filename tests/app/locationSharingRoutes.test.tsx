import { matchRoutes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';

import { createRoutes } from '../../src/app/router';
import {
  clearStoredToken,
  setStoredToken
} from '../../src/shared/auth/session';
import {
  ADMIN_TEST_TOKEN,
  VALID_TEST_TOKEN
} from '../fixtures/auth/authFixtures';
import { buildLocation } from '../fixtures/locations/buildLocation';
import { buildPage } from '../fixtures/locationSharing/buildLocationSharing';
import { renderAppRoute } from '../test-utils/renderAppRoute';
import { unmountAndRestoreGlobals } from '../test-utils/restoreGlobals';
import { okResponse, stubFetchByRequest } from '../test-utils/stubFetch';

vi.mock('../../src/config/features', () => ({
  IS_LOCATION_SHARING_ENABLED: true
}));

const PATHS = ['/invitations', '/locations/loc-1/sharing'];

function matchedPath(path: string, isEnabled: boolean) {
  return matchRoutes(createRoutes(false, isEnabled), path)?.at(-1)?.route.path;
}

beforeEach(() => {
  sessionStorage.clear();
  clearStoredToken();
  stubFetchByRequest(() => okResponse(buildPage([])));
});

afterEach(() => {
  unmountAndRestoreGlobals();
  clearStoredToken();
});

describe('location sharing routes', () => {
  it.each(PATHS)('registers %s only with the feature on', (path) => {
    expect(matchedPath(path, true)).not.toBe('*');
    expect(matchedPath(path, false)).toBe('*');
  });

  it.each(PATHS)(
    'sends an anonymous visitor of %s to /login and keeps the way back',
    async (path) => {
      const router = renderAppRoute(path);

      await waitFor(() =>
        expect(router.state.location.pathname).toBe('/login')
      );
      expect(router.state.location.state).toMatchObject({
        from: { pathname: path }
      });
    }
  );

  it.each([
    ['user', VALID_TEST_TOKEN],
    ['admin', ADMIN_TEST_TOKEN]
  ])('shows the invitations to a signed-in %s', async (_role, token) => {
    setStoredToken(token);

    renderAppRoute('/invitations');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Invitaciones' })
    ).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Invitaciones · MiBancal'));
  });

  it.each([
    ['user', VALID_TEST_TOKEN],
    ['admin', ADMIN_TEST_TOKEN]
  ])('shows the sharing page to a signed-in %s', async (_role, token) => {
    setStoredToken(token);
    stubFetchByRequest((url) =>
      okResponse(
        url.endsWith('/locations/loc-1')
          ? buildLocation({ id: 'loc-1' })
          : buildPage([]),
        { etag: '"1"' }
      )
    );

    renderAppRoute('/locations/loc-1/sharing');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Invitar a Huerto de casa'
      })
    ).toBeInTheDocument();
  });
});
