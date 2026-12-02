import { describe, it, vi } from 'vitest';

vi.mock('../../src/config/env', () => ({
  GOOGLE_CLIENT_ID: undefined,
  GITHUB_CLIENT_ID: undefined,
  FEATURE_SSO_PREVIEW: false
}));

import Login from '../../src/pages/auth/Login';
import Register from '../../src/pages/auth/Register';
import { expectNoAxeViolations } from '../test-utils/axe';
import { renderWithProviders } from '../test-utils/renderWithProviders';

describe('Legal and Compliance without SSO a11y', () => {
  it.each(['light', 'dark'] as const)(
    'has no axe violations for Register page without SSO in %s theme',
    async (theme) => {
      const { container } = renderWithProviders(<Register />, {
        route: '/register'
      });

      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations for Login page without SSO in %s theme',
    async (theme) => {
      const { container } = renderWithProviders(<Login />, {
        route: '/login'
      });

      await expectNoAxeViolations(container, { theme });
    }
  );
});
