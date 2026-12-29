import { matchRoutes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';

it('leaves out the design system page in the production build', async () => {
  vi.stubEnv('DEV', false);
  const { routes } = await import('../../src/app/router');

  const matches = matchRoutes(routes, '/dev/design-system');

  expect(matches?.at(-1)?.route.path).toBe('*');
});
