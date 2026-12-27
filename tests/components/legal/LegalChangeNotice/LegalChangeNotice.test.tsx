import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LegalChangeNotice from '../../../../src/components/legal/LegalChangeNotice/LegalChangeNotice';

const FIRST_ACCOUNT = '00000000-0000-4000-8000-000000000001';
const SECOND_ACCOUNT = '00000000-0000-4000-8000-000000000002';
const NOTICE = { name: 'Cambios en los textos legales' };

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
    [/^Política de privacidad/i, '/privacidad'],
    [/^Términos de uso/i, '/terminos']
  ])('links %s in a new tab', (name, path) => {
    renderNotice();

    const link = screen.getByRole('link', { name });

    expect(link).toHaveAttribute('href', path);
    expect(link).toHaveAttribute('target', '_blank');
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

    expect(screen.getByRole('complementary', NOTICE)).toBeInTheDocument();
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
