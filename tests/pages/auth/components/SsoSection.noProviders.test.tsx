import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../../src/config/env', () => ({
  GOOGLE_CLIENT_ID: undefined,
  GITHUB_CLIENT_ID: undefined
}));

import { SsoSection } from '../../../../src/pages/auth/components/SsoSection';

describe('SsoSection with no providers configured', () => {
  it('renders nothing when no SSO providers are configured, even if beforeGroup is provided', () => {
    const { container } = render(
      <SsoSection
        onGoogleCredential={vi.fn()}
        disabled={false}
        beforeGroup={
          <div data-testid="test-before-group">No deberia verse</div>
        }
      />
    );

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByTestId('test-before-group')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: /continuar con google o github/i })
    ).not.toBeInTheDocument();
  });
});
