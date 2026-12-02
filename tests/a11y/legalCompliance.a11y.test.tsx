import { beforeEach, describe, it, vi } from 'vitest';

vi.mock('../../src/config/env', () => ({
  GOOGLE_CLIENT_ID: 'test-google-id',
  GITHUB_CLIENT_ID: 'test-github-id',
  FEATURE_SSO_PREVIEW: false
}));

vi.mock('../../src/shared/auth/googleSdk', () => ({
  loadGoogleSdk: vi.fn().mockResolvedValue(undefined)
}));

import AccountDropdown from '../../src/components/layout/AccountDropdown/AccountDropdown';
import AuthLayout from '../../src/pages/auth/AuthLayout';
import Login from '../../src/pages/auth/Login';
import Register from '../../src/pages/auth/Register';
import LegalDocumentPage from '../../src/pages/legal/LegalDocumentPage/LegalDocumentPage';
import { LEGAL_DOCUMENTS } from '../../src/shared/legal/legalDocuments';
import { VALID_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import { expectNoAxeViolations } from '../test-utils/axe';
import { renderWithProviders } from '../test-utils/renderWithProviders';

describe('Legal and Compliance a11y', () => {
  beforeEach(() => {
    vi.stubGlobal('google', {
      accounts: {
        id: {
          initialize: vi.fn(),
          renderButton: vi.fn(),
          prompt: vi.fn()
        }
      }
    });
  });

  it.each(['light', 'dark'] as const)(
    'has no axe violations for any legal document in %s theme',
    async (theme) => {
      for (const document of LEGAL_DOCUMENTS) {
        const source = await document.loadSource();
        const { container } = renderWithProviders(
          <LegalDocumentPage document={document} source={source} />
        );

        await expectNoAxeViolations(container, { theme });
      }
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations for Register page with legal notice in %s theme',
    async (theme) => {
      const { container } = renderWithProviders(<Register />, {
        route: '/register'
      });

      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations for Login page with legal notice and SSO in %s theme',
    async (theme) => {
      const { container } = renderWithProviders(<Login />, {
        route: '/login'
      });

      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations for AccountDropdown open without session in %s theme',
    async (theme) => {
      const triggerRef = { current: document.createElement('button') };
      const { container } = renderWithProviders(
        <AccountDropdown
          isOpen={true}
          onClose={vi.fn()}
          triggerRef={triggerRef}
        />
      );

      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations for AccountDropdown open with session in %s theme',
    async (theme) => {
      const triggerRef = { current: document.createElement('button') };
      const { container } = renderWithProviders(
        <AccountDropdown
          isOpen={true}
          onClose={vi.fn()}
          triggerRef={triggerRef}
        />,
        { initialToken: VALID_TEST_TOKEN }
      );

      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations for AuthLayout footer at /forgot-password in %s theme',
    async (theme) => {
      const { container } = renderWithProviders(<AuthLayout />, {
        route: '/forgot-password'
      });

      await expectNoAxeViolations(container, { theme });
    }
  );
});
