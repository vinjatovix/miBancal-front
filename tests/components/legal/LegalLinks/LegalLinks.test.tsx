import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { LegalLinks } from '../../../../src/components/legal/LegalLinks/LegalLinks';

describe('LegalLinks', () => {
  it('renders navigation element with three links in exact order opening in same tab by default', () => {
    render(
      <MemoryRouter>
        <LegalLinks />
      </MemoryRouter>
    );

    const nav = screen.getByRole('navigation', { name: 'Documentos legales' });
    const links = within(nav).getAllByRole('link');

    expect(links).toHaveLength(3);
    expect(links[0]).toHaveTextContent('Aviso legal');
    expect(links[0]).toHaveAttribute('href', '/legal');
    expect(links[0]).not.toHaveAttribute('target');

    expect(links[1]).toHaveTextContent('Política de privacidad');
    expect(links[1]).toHaveAttribute('href', '/privacidad');
    expect(links[1]).not.toHaveAttribute('target');

    expect(links[2]).toHaveTextContent('Términos de uso');
    expect(links[2]).toHaveAttribute('href', '/terminos');
    expect(links[2]).not.toHaveAttribute('target');
  });

  it('renders links opening in new tab with accessible suffix when openInNewTab is true', () => {
    render(
      <MemoryRouter>
        <LegalLinks openInNewTab={true} />
      </MemoryRouter>
    );

    const nav = screen.getByRole('navigation', { name: 'Documentos legales' });
    const links = within(nav).getAllByRole('link');

    expect(links).toHaveLength(3);

    expect(links[0]).toHaveAccessibleName(
      'Aviso legal (se abre en una pestaña nueva)'
    );
    expect(links[0]).toHaveAttribute('target', '_blank');
    expect(links[0]).toHaveAttribute('rel', 'noopener noreferrer');

    expect(links[1]).toHaveAccessibleName(
      'Política de privacidad (se abre en una pestaña nueva)'
    );
    expect(links[1]).toHaveAttribute('target', '_blank');
    expect(links[1]).toHaveAttribute('rel', 'noopener noreferrer');

    expect(links[2]).toHaveAccessibleName(
      'Términos de uso (se abre en una pestaña nueva)'
    );
    expect(links[2]).toHaveAttribute('target', '_blank');
    expect(links[2]).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
