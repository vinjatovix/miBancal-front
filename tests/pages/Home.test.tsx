import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { coreMessages } from '../../src/i18n/messages/core';
import Home from '../../src/pages/Home';

function renderHome() {
  return render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>
  );
}

describe('Home Page', () => {
  it('renders brand title and contact email link', () => {
    renderHome();

    expect(
      screen.getByRole('heading', { level: 1, name: 'MiBancal' })
    ).toBeInTheDocument();
    const emailLink = screen.getByRole('link', { name: 'hola@mibancal.app' });
    expect(emailLink).toBeInTheDocument();
    expect(emailLink).toHaveAttribute('href', 'mailto:hola@mibancal.app');
  });

  it('invites to write in plural before the contact email', () => {
    renderHome();

    const emailLink = screen.getByRole('link', { name: 'hola@mibancal.app' });
    expect(emailLink.parentElement).toHaveTextContent(
      /^Escríbenos a hola@mibancal\.app$/
    );
  });

  it('keeps the app information texts free of first person singular', () => {
    const singular =
      /(^|[^\p{L}])(escríbeme|me|mi|mío|yo|soy|estoy)(?!\p{L})/iu;

    for (const text of Object.values(coreMessages.app.info)) {
      expect(text).not.toMatch(singular);
    }
  });

  it('does not render github issues links', () => {
    renderHome();

    expect(screen.queryByText(/O abre un issue en/i)).toBeNull();
    expect(
      screen.queryByRole('link', { name: /github\.com.*issues/i })
    ).toBeNull();
  });

  it('renders the three legal document links navigating within the app', () => {
    renderHome();

    const legalNav = screen.getByRole('navigation', {
      name: 'Documentos legales'
    });
    const links = within(legalNav).getAllByRole('link');

    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/legal',
      '/privacidad',
      '/terminos'
    ]);
    links.forEach((link) => {
      expect(link).not.toHaveAttribute('target', '_blank');
    });
  });
});
