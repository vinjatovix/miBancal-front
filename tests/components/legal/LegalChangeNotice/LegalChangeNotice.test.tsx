import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LegalChangeNotice from '../../../../src/components/legal/LegalChangeNotice/LegalChangeNotice';
import {
  PRIVACY_POLICY_VERSION,
  TERMS_OF_USE_VERSION
} from '../../../../src/shared/legal/legalDocuments';

const FIRST_ACCOUNT = '00000000-0000-4000-8000-000000000001';
const SECOND_ACCOUNT = '00000000-0000-4000-8000-000000000002';
const NOTICE = { name: 'Cambios en los textos legales' };
const PRIVACY_LINK = { name: /^Política de privacidad/i };
const TERMS_LINK = { name: /^Términos de uso/i };
const TERMS_MESSAGE = /Hemos cambiado la/;
const PRIVACY_MESSAGE = /ahora qué ven las personas que editan tus ubicaciones/;

function termsKey(accountId: string): string {
  return `agro_legal_change_notice_${TERMS_OF_USE_VERSION}_${accountId}`;
}

function privacyKey(accountId: string): string {
  return `agro_privacy_change_notice_${PRIVACY_POLICY_VERSION}_${accountId}`;
}

function renderNotice(accountId = FIRST_ACCOUNT) {
  return render(
    <MemoryRouter>
      <LegalChangeNotice accountId={accountId} />
    </MemoryRouter>
  );
}

async function closeNotice() {
  await userEvent
    .setup()
    .click(screen.getByRole('button', { name: 'Cerrar aviso' }));
}

describe('LegalChangeNotice', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    [PRIVACY_LINK, '/privacidad'],
    [TERMS_LINK, '/terminos']
  ])('links $name once in a new tab', (link, path) => {
    renderNotice();

    const element = screen.getByRole('link', link);

    expect(element).toHaveAttribute('href', path);
    expect(element).toHaveAttribute('target', '_blank');
  });

  it('shows both messages to an account that closed none', () => {
    renderNotice();

    const notice = screen.getByRole('complementary', NOTICE);
    expect(notice).toHaveTextContent(TERMS_MESSAGE);
    expect(notice).toHaveTextContent(PRIVACY_MESSAGE);
  });

  it('shows only the message of the policy when the terms were closed before', () => {
    localStorage.setItem(
      `agro_legal_change_notice_2026-12-28_${FIRST_ACCOUNT}`,
      'closed'
    );

    renderNotice();

    const notice = screen.getByRole('complementary', NOTICE);
    expect(notice).toHaveTextContent(PRIVACY_MESSAGE);
    expect(notice).not.toHaveTextContent(TERMS_MESSAGE);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/privacidad');
  });

  it('shows only the message of the terms when the policy was closed before', () => {
    localStorage.setItem(privacyKey(FIRST_ACCOUNT), 'closed');

    renderNotice();

    const notice = screen.getByRole('complementary', NOTICE);
    expect(notice).toHaveTextContent(TERMS_MESSAGE);
    expect(notice).not.toHaveTextContent(PRIVACY_MESSAGE);
  });

  it('remembers that both messages were closed', async () => {
    renderNotice();

    await closeNotice();

    expect(localStorage.getItem(termsKey(FIRST_ACCOUNT))).toBe('closed');
    expect(localStorage.getItem(privacyKey(FIRST_ACCOUNT))).toBe('closed');
  });

  it('stays closed for the account that closed it and appears for another one', async () => {
    const { unmount } = renderNotice();
    await closeNotice();
    expect(screen.queryByRole('complementary', NOTICE)).toBeNull();
    unmount();

    const returning = renderNotice();
    expect(screen.queryByRole('complementary', NOTICE)).toBeNull();
    returning.unmount();

    renderNotice(SECOND_ACCOUNT);
    expect(screen.getByRole('complementary', NOTICE)).toBeInTheDocument();
  });

  it('appears again when the terms have a newer version', async () => {
    localStorage.setItem(
      `agro_legal_change_notice_2026-12-01_${FIRST_ACCOUNT}`,
      'closed'
    );

    renderNotice();

    expect(screen.getByRole('complementary', NOTICE)).toHaveTextContent(
      TERMS_MESSAGE
    );
  });

  it('moves the focus to the main content when it is closed', async () => {
    render(
      <MemoryRouter>
        <LegalChangeNotice accountId={FIRST_ACCOUNT} />
        <main>
          <button type="button">Añadir bancal</button>
        </main>
      </MemoryRouter>
    );

    await closeNotice();

    const main = screen.getByRole('main');
    expect(main).toHaveFocus();

    await userEvent.setup().tab();

    expect(screen.getByRole('button', { name: 'Añadir bancal' })).toHaveFocus();
    expect(main).not.toHaveAttribute('tabindex');
  });

  it('closes even if the browser storage cannot be read or written', async () => {
    const read = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('storage blocked');
      });
    const write = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('storage blocked');
      });
    renderNotice();
    expect(screen.getByRole('complementary', NOTICE)).toBeInTheDocument();

    await closeNotice();

    expect(read).toHaveBeenCalled();
    expect(write).toHaveBeenCalled();
    expect(screen.queryByRole('complementary', NOTICE)).toBeNull();
  });
});
