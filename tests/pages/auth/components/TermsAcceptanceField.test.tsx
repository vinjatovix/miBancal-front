import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { TermsAcceptanceField } from '../../../../src/pages/auth/components/TermsAcceptanceField';

describe('TermsAcceptanceField', () => {
  it('renders required unchecked checkbox by default', () => {
    render(
      <MemoryRouter>
        <TermsAcceptanceField
          id="reg-terms"
          checked={false}
          showError={false}
          onChange={vi.fn()}
          onBlur={vi.fn()}
        />
      </MemoryRouter>
    );

    const checkbox = screen.getByRole('checkbox', {
      name: /declaro que tengo al menos 14 años/i
    });

    expect(checkbox).toBeInTheDocument();
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBeRequired();
  });

  it('has exact full accessible name including suffixes for each legal link', () => {
    render(
      <MemoryRouter>
        <TermsAcceptanceField
          id="reg-terms"
          checked={false}
          showError={false}
          onChange={vi.fn()}
          onBlur={vi.fn()}
        />
      </MemoryRouter>
    );

    const checkbox = screen.getByRole('checkbox', {
      name: 'Declaro que tengo al menos 14 años, acepto los Términos de Uso (se abre en una pestaña nueva) y he leído la Política de Privacidad (se abre en una pestaña nueva)'
    });

    expect(checkbox).toBeInTheDocument();
  });

  it('renders terms and privacy links with target="_blank" and correct paths', () => {
    render(
      <MemoryRouter>
        <TermsAcceptanceField
          id="reg-terms"
          checked={false}
          showError={false}
          onChange={vi.fn()}
          onBlur={vi.fn()}
        />
      </MemoryRouter>
    );

    const termsLink = screen.getByRole('link', {
      name: 'Términos de Uso (se abre en una pestaña nueva)'
    });
    const privacyLink = screen.getByRole('link', {
      name: 'Política de Privacidad (se abre en una pestaña nueva)'
    });

    expect(termsLink).toHaveAttribute('href', '/terminos');
    expect(termsLink).toHaveAttribute('target', '_blank');
    expect(termsLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(privacyLink).toHaveAttribute('href', '/privacidad');
    expect(privacyLink).toHaveAttribute('target', '_blank');
    expect(privacyLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('does not trigger onChange when clicking on a legal link inside the label', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <MemoryRouter>
        <TermsAcceptanceField
          id="reg-terms"
          checked={false}
          showError={false}
          onChange={handleChange}
          onBlur={vi.fn()}
        />
      </MemoryRouter>
    );

    const termsLink = screen.getByRole('link', {
      name: 'Términos de Uso (se abre en una pestaña nueva)'
    });
    await user.click(termsLink);

    expect(handleChange).not.toHaveBeenCalled();
  });

  it('displays error text, marks aria-invalid="true" and provides accessible description when showError is true', () => {
    render(
      <MemoryRouter>
        <TermsAcceptanceField
          id="reg-terms"
          checked={false}
          showError={true}
          onChange={vi.fn()}
          onBlur={vi.fn()}
        />
      </MemoryRouter>
    );

    const checkbox = screen.getByRole('checkbox', {
      name: /declaro que tengo al menos 14 años/i
    });
    const errorContainer = document.getElementById('reg-terms-error');

    expect(checkbox).toHaveAttribute('aria-invalid', 'true');
    expect(checkbox).toHaveAccessibleDescription(
      'Debes marcar esta casilla para crear la cuenta.'
    );
    expect(errorContainer).toBeInTheDocument();
    expect(errorContainer).toHaveAttribute('aria-live', 'polite');
    expect(errorContainer).toHaveTextContent(
      'Debes marcar esta casilla para crear la cuenta.'
    );
  });

  it('keeps error container in DOM with empty text when showError is false', () => {
    render(
      <MemoryRouter>
        <TermsAcceptanceField
          id="reg-terms"
          checked={false}
          showError={false}
          onChange={vi.fn()}
          onBlur={vi.fn()}
        />
      </MemoryRouter>
    );

    const errorContainer = document.getElementById('reg-terms-error');

    expect(errorContainer).toBeInTheDocument();
    expect(errorContainer).toHaveAttribute('aria-live', 'polite');
    expect(errorContainer).toHaveTextContent('');
  });

  it('calls onBlur when user focuses and leaves the checkbox', async () => {
    const user = userEvent.setup();
    const handleBlur = vi.fn();

    render(
      <MemoryRouter>
        <TermsAcceptanceField
          id="reg-terms"
          checked={false}
          showError={false}
          onChange={vi.fn()}
          onBlur={handleBlur}
        />
      </MemoryRouter>
    );

    const checkbox = screen.getByRole('checkbox', {
      name: /declaro que tengo al menos 14 años/i
    });
    await user.click(checkbox);
    await user.tab();

    expect(handleBlur).toHaveBeenCalled();
  });
});
