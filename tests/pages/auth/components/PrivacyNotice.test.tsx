import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { PrivacyNotice } from '../../../../src/pages/auth/components/PrivacyNotice';
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_OWNER_NAME
} from '../../../../src/shared/legal/legalIdentity';

describe('PrivacyNotice', () => {
  it('renders section region with accessible name and level 2 heading', () => {
    render(
      <MemoryRouter>
        <PrivacyNotice />
      </MemoryRouter>
    );

    const region = screen.getByRole('region', {
      name: 'Información básica sobre protección de datos'
    });
    const heading = screen.getByRole('heading', {
      level: 2,
      name: 'Información básica sobre protección de datos'
    });

    expect(region).toBeInTheDocument();
    expect(heading).toBeInTheDocument();
  });

  it('renders dl terms in exact order Responsable, Finalidad, Legitimación, Destinatarios, Derechos, Más información', () => {
    const { container } = render(
      <MemoryRouter>
        <PrivacyNotice />
      </MemoryRouter>
    );

    const termElements = container.querySelectorAll('dt');
    const terms = Array.from(termElements).map((el) => el.textContent?.trim());

    expect(terms).toEqual([
      'Responsable',
      'Finalidad',
      'Legitimación',
      'Destinatarios',
      'Derechos',
      'Más información'
    ]);
  });

  it('renders controller value populated from LEGAL_OWNER_NAME', () => {
    render(
      <MemoryRouter>
        <PrivacyNotice />
      </MemoryRouter>
    );

    const expectedText = `${LEGAL_OWNER_NAME}, titular de mibancal.`;
    expect(screen.getByText(expectedText)).toBeInTheDocument();
  });

  it('renders exact texts for purpose, legal basis, and recipients', () => {
    render(
      <MemoryRouter>
        <PrivacyNotice />
      </MemoryRouter>
    );

    expect(
      screen.getByText('Gestionar tu cuenta y prestarte el servicio.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Ejecución de las condiciones de uso.')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Proveedores que alojan el servicio en la UE y envían los emails desde EE. UU., con garantías adecuadas. Los mensajes que nos envías llegan a Gmail, y Google los trata por su cuenta. Puede hacerlo fuera de la UE. No cedemos datos a nadie más, salvo que una ley nos obligue.'
      )
    ).toBeInTheDocument();
  });

  it('renders contact email inside rights value as mailto link', () => {
    const { container } = render(
      <MemoryRouter>
        <PrivacyNotice />
      </MemoryRouter>
    );

    const rightsDefinition = container.querySelector('dd:nth-of-type(5)');
    expect(rightsDefinition).toHaveTextContent(
      `Acceso, rectificación, supresión y demás derechos en ${LEGAL_CONTACT_EMAIL}.`
    );
    const emailLink = within(rightsDefinition as HTMLElement).getByRole(
      'link',
      { name: LEGAL_CONTACT_EMAIL }
    );
    expect(emailLink).toHaveAttribute('href', `mailto:${LEGAL_CONTACT_EMAIL}`);
    expect(emailLink).not.toHaveAttribute('target');
  });

  it('renders more information as link to privacy policy opening in new tab', () => {
    const { container } = render(
      <MemoryRouter>
        <PrivacyNotice />
      </MemoryRouter>
    );

    const moreInfoDefinition = container.querySelector('dd:nth-of-type(6)');
    const link = within(moreInfoDefinition as HTMLElement).getByRole('link', {
      name: 'Política de Privacidad (se abre en una pestaña nueva)'
    });

    expect(link).toHaveAttribute('href', '/privacidad');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('contains no form controls', () => {
    const { container } = render(
      <MemoryRouter>
        <PrivacyNotice />
      </MemoryRouter>
    );

    const formControls = container.querySelectorAll(
      'input, button, select, textarea'
    );
    expect(formControls).toHaveLength(0);
  });
});
