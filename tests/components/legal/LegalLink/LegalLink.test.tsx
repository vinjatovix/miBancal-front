import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { LegalLink } from '../../../../src/components/legal/LegalLink/LegalLink';

describe('LegalLink', () => {
  it('renders internal link with localized label by default', () => {
    render(
      <MemoryRouter>
        <LegalLink documentId="privacyPolicy" />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: 'Política de privacidad' });

    expect(link).toHaveAttribute('href', '/privacidad');
    expect(link).not.toHaveAttribute('target');
    expect(link).not.toHaveAttribute('rel');
  });

  it('renders link opening in new tab with accessible suffix when openInNewTab is true', () => {
    render(
      <MemoryRouter>
        <LegalLink documentId="privacyPolicy" openInNewTab />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', {
      name: 'Política de privacidad (se abre en una pestaña nueva)'
    });

    expect(link).toHaveAttribute('href', '/privacidad');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders custom children as visible text while preserving accessible suffix', () => {
    render(
      <MemoryRouter>
        <LegalLink documentId="termsOfUse" openInNewTab>
          Términos de Uso
        </LegalLink>
      </MemoryRouter>
    );

    const link = screen.getByRole('link', {
      name: 'Términos de Uso (se abre en una pestaña nueva)'
    });

    expect(link).toHaveAttribute('href', '/terminos');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('applies custom className to link element', () => {
    render(
      <MemoryRouter>
        <LegalLink documentId="legalNotice" className="custom-legal-link" />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: 'Aviso legal' });

    expect(link).toHaveClass('custom-legal-link');
  });
});
