import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../../src/config/env', () => ({
  GOOGLE_CLIENT_ID: 'test-google-client-id',
  GITHUB_CLIENT_ID: 'test-github-client-id'
}));

vi.mock('../../../../src/shared/auth/googleSdk', () => ({
  loadGoogleSdk: vi.fn().mockResolvedValue(undefined)
}));

const mockDismissAll = vi.fn();
vi.mock('../../../../src/shared/toast/useToast', () => ({
  useToast: () => ({
    dismissAll: mockDismissAll,
    showErrorToast: vi.fn(),
    showSuccessToast: vi.fn()
  })
}));

import { SsoSection } from '../../../../src/pages/auth/components/SsoSection';

describe('SsoSection with providers configured', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it('renders separator and both Google and GitHub SSO buttons', () => {
    render(
      <MemoryRouter>
        <SsoSection onGoogleCredential={vi.fn()} disabled={false} />
      </MemoryRouter>
    );

    expect(screen.getByText('o')).toBeInTheDocument();
    expect(
      screen.getByTestId('google-auth-desktop-container')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /continuar con github/i })
    ).toBeInTheDocument();
  });

  it('passes disabled state to both SSO buttons', () => {
    render(
      <MemoryRouter>
        <SsoSection onGoogleCredential={vi.fn()} disabled={true} />
      </MemoryRouter>
    );

    const googleContainer = screen.getByTestId('google-auth-desktop-container');
    const githubButton = screen.getByRole('button', {
      name: /continuar con github/i
    });

    expect(googleContainer).toHaveClass('google-auth-button-disabled');
    expect(githubButton).toBeDisabled();
  });

  it('dismisses all toasts when user clicks inside the SSO buttons container', () => {
    const { container } = render(
      <MemoryRouter>
        <SsoSection onGoogleCredential={vi.fn()} disabled={false} />
      </MemoryRouter>
    );

    const buttonsContainer = container.querySelector('.auth-sso-buttons');
    if (!buttonsContainer) {
      throw new Error('Buttons container not found');
    }

    fireEvent.click(buttonsContainer);

    expect(mockDismissAll).toHaveBeenCalled();
  });

  it('renders sso group described by the full legal legend text', () => {
    render(
      <MemoryRouter>
        <SsoSection onGoogleCredential={vi.fn()} disabled={false} />
      </MemoryRouter>
    );

    const group = screen.getByRole('group', {
      name: 'Continuar con Google o GitHub'
    });
    expect(group).toHaveAccessibleDescription(
      'Al continuar con Google o GitHub, declaras tener al menos 14 años, aceptas los Términos de Uso (se abre en una pestaña nueva) y confirmas haber leído la Política de Privacidad (se abre en una pestaña nueva)'
    );
  });

  it('precedes the buttons container with the legend in the DOM and contains target blank links', () => {
    const { container } = render(
      <MemoryRouter>
        <SsoSection onGoogleCredential={vi.fn()} disabled={false} />
      </MemoryRouter>
    );

    const legend = container.querySelector('.auth-sso-legend');
    const buttons = container.querySelector('.auth-sso-buttons');
    if (!legend || !buttons) {
      throw new Error('Legend or buttons not found');
    }

    const legendToButtons =
      legend.compareDocumentPosition(buttons) &
      Node.DOCUMENT_POSITION_FOLLOWING;
    expect(Boolean(legendToButtons)).toBe(true);

    const termsLink = within(legend as HTMLElement).getByRole('link', {
      name: 'Términos de Uso (se abre en una pestaña nueva)'
    });
    const privacyLink = within(legend as HTMLElement).getByRole('link', {
      name: 'Política de Privacidad (se abre en una pestaña nueva)'
    });

    expect(termsLink).toHaveAttribute('href', '/terminos');
    expect(termsLink).toHaveAttribute('target', '_blank');
    expect(termsLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(privacyLink).toHaveAttribute('href', '/privacidad');
    expect(privacyLink).toHaveAttribute('target', '_blank');
    expect(privacyLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders beforeGroup between separator and group', () => {
    const { container } = render(
      <MemoryRouter>
        <SsoSection
          onGoogleCredential={vi.fn()}
          disabled={false}
          beforeGroup={
            <div data-testid="before-group-content">Extra Notice</div>
          }
        />
      </MemoryRouter>
    );

    const separator = container.querySelector('.auth-sso-separator');
    const beforeGroup = screen.getByTestId('before-group-content');
    const group = screen.getByRole('group', {
      name: 'Continuar con Google o GitHub'
    });

    if (!separator) {
      throw new Error('Separator not found');
    }

    const sepToBefore =
      separator.compareDocumentPosition(beforeGroup) &
      Node.DOCUMENT_POSITION_FOLLOWING;
    const beforeToGroup =
      beforeGroup.compareDocumentPosition(group) &
      Node.DOCUMENT_POSITION_FOLLOWING;

    expect(Boolean(sepToBefore)).toBe(true);
    expect(Boolean(beforeToGroup)).toBe(true);
  });
});
