import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import MainLayout from '../../../src/components/layout/MainLayout';
import * as authServiceModule from '../../../src/services/auth.service';
import { SESSION_TEST_TOKEN } from '../../fixtures/auth/authFixtures';
import { createDeferred } from '../../test-utils/createDeferred';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

const PROGRESS = 'Cerrando sesión…';

async function pressSignOut() {
  const answer = createDeferred<void>();
  const request = vi
    .spyOn(authServiceModule, 'logout')
    .mockReturnValue(answer.promise);
  const user = userEvent.setup();
  renderWithProviders(<MainLayout />, {
    initialToken: SESSION_TEST_TOKEN,
    route: '/plants',
    path: '/plants',
    exits: []
  });
  await user.click(
    screen.getByRole('button', { name: 'Menú de cuenta y configuración' })
  );
  const button = screen.getByRole('menuitem', { name: 'Cerrar sesión' });
  await user.click(button);
  return {
    user,
    button,
    request,
    confirm: () => act(async () => answer.resolve())
  };
}

describe('AccountDropdown while signing out', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the progress in the button and keeps the focus', async () => {
    const { button, confirm } = await pressSignOut();

    expect(button).toHaveTextContent(PROGRESS);
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();

    await confirm();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('keeps announcing the progress with the menu closed', async () => {
    const { user, confirm } = await pressSignOut();
    const announcement = screen
      .getAllByRole('status')
      .find((status) => status.textContent === PROGRESS);

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(announcement).toBeInTheDocument();
    expect(announcement).toHaveTextContent(PROGRESS);
    await confirm();
    expect(announcement).toBeEmptyDOMElement();
  });
});
