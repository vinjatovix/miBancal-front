import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../../src/config/env', () => ({
  GOOGLE_CLIENT_ID: 'test-google-client-id',
  GITHUB_CLIENT_ID: undefined
}));

vi.mock('../../../../src/shared/auth/googleSdk', () => ({
  loadGoogleSdk: vi.fn().mockResolvedValue(undefined)
}));

import { SsoSection } from '../../../../src/pages/auth/components/SsoSection';

describe('SsoSection with Google provider only', () => {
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

  it('renders group and legal legend even when only one provider is configured', () => {
    render(
      <MemoryRouter>
        <SsoSection onGoogleCredential={vi.fn()} disabled={false} />
      </MemoryRouter>
    );

    const group = screen.getByRole('group', {
      name: 'Continuar con Google o GitHub'
    });
    expect(group).toBeInTheDocument();
    expect(group).toHaveAccessibleDescription(
      'Al continuar con Google o GitHub, declaras tener al menos 14 años, aceptas los Términos de Uso (se abre en una pestaña nueva) y confirmas haber leído la Política de Privacidad (se abre en una pestaña nueva)'
    );
  });
});
