import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import {
  createMemoryRouter,
  Link,
  MemoryRouter,
  RouterProvider
} from 'react-router-dom';

import {
  UnsavedChangesGuard,
  type BlockedNavigation,
  type NavigationTransition
} from '../../../../src/shared/components/UnsavedChangesGuard/UnsavedChangesGuard';

const PROMPT = 'Hay cambios sin guardar. ¿Deseas descartarlos y salir?';

interface GuardOptions {
  readonly onConfirm?: () => void;
  readonly shouldBlock?: (transition: NavigationTransition) => boolean;
  readonly renderPrompt?: (navigation: BlockedNavigation) => ReactNode;
}

function renderInDataRouter(when: boolean, options: GuardOptions = {}) {
  const router = createMemoryRouter(
    [
      {
        path: '/form',
        element: (
          <>
            <UnsavedChangesGuard
              when={when}
              prompt={PROMPT}
              onConfirm={options.onConfirm}
              shouldBlock={options.shouldBlock}
              renderPrompt={options.renderPrompt}
            />
            <Link to="/other">salir</Link>
          </>
        )
      },
      { path: '/other', element: <div>OTHER</div> }
    ],
    { initialEntries: ['/form'] }
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('UnsavedChangesGuard', () => {
  it('does not block navigation when there are no changes', async () => {
    const user = userEvent.setup();
    renderInDataRouter(false);

    await user.click(screen.getByRole('link', { name: 'salir' }));

    expect(screen.getByText('OTHER')).toBeInTheDocument();
  });

  it('blocks navigation with changes and allows to continue editing', async () => {
    const user = userEvent.setup();
    const router = renderInDataRouter(true);

    await user.click(screen.getByRole('link', { name: 'salir' }));
    await user.click(
      await screen.findByRole('button', { name: 'Continuar editando' })
    );

    expect(router.state.location.pathname).toBe('/form');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('deja salir al confirmar el descarte', async () => {
    const user = userEvent.setup();
    renderInDataRouter(true);

    await user.click(screen.getByRole('link', { name: 'salir' }));
    await user.click(
      await screen.findByRole('button', { name: 'Descartar cambios' })
    );

    expect(await screen.findByText('OTHER')).toBeInTheDocument();
  });

  it('calls onConfirm once before completing the navigation', async () => {
    const user = userEvent.setup();
    const pathnamesAtConfirm: string[] = [];
    const router = renderInDataRouter(true, {
      onConfirm: () => pathnamesAtConfirm.push(router.state.location.pathname)
    });

    await user.click(screen.getByRole('link', { name: 'salir' }));
    await user.click(
      await screen.findByRole('button', { name: 'Descartar cambios' })
    );

    expect(await screen.findByText('OTHER')).toBeInTheDocument();
    expect(pathnamesAtConfirm).toEqual(['/form']);
  });

  it('does not call onConfirm nor navigate when the user keeps editing', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const router = renderInDataRouter(true, { onConfirm });

    await user.click(screen.getByRole('link', { name: 'salir' }));
    await user.click(
      await screen.findByRole('button', { name: 'Continuar editando' })
    );

    expect(onConfirm).not.toHaveBeenCalled();
    expect(router.state.location.pathname).toBe('/form');
  });

  it('navigates without the dialog when shouldBlock returns false', async () => {
    const user = userEvent.setup();
    renderInDataRouter(true, { shouldBlock: () => false });

    await user.click(screen.getByRole('link', { name: 'salir' }));

    expect(await screen.findByText('OTHER')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('opens the dialog when shouldBlock returns true', async () => {
    const user = userEvent.setup();
    const router = renderInDataRouter(true, { shouldBlock: () => true });

    await user.click(screen.getByRole('link', { name: 'salir' }));

    expect(
      await screen.findByRole('button', { name: 'Descartar cambios' })
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/form');
  });

  function renderOwnPrompt({ proceed, reset }: BlockedNavigation) {
    return (
      <>
        <button onClick={proceed}>Go on</button>
        <button onClick={reset}>Stay</button>
      </>
    );
  }

  it('shows its own prompt only while the navigation is blocked', async () => {
    const user = userEvent.setup();
    const router = renderInDataRouter(true, { renderPrompt: renderOwnPrompt });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'salir' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Stay' }));

    expect(router.state.location.pathname).toBe('/form');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('leaves when its own prompt proceeds', async () => {
    const user = userEvent.setup();
    renderInDataRouter(true, { renderPrompt: renderOwnPrompt });

    await user.click(screen.getByRole('link', { name: 'salir' }));
    await user.click(await screen.findByRole('button', { name: 'Go on' }));

    expect(await screen.findByText('OTHER')).toBeInTheDocument();
  });

  it('avisa antes de cerrar o recargar la pestaña con cambios', () => {
    render(
      <MemoryRouter>
        <UnsavedChangesGuard when prompt={PROMPT} />
      </MemoryRouter>
    );
    const event = new Event('beforeunload', { cancelable: true });

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it('no avisa al cerrar la pestaña sin cambios', () => {
    render(
      <MemoryRouter>
        <UnsavedChangesGuard when={false} prompt={PROMPT} />
      </MemoryRouter>
    );
    const event = new Event('beforeunload', { cancelable: true });

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
  });

  it('funciona sin router de datos (solo beforeunload)', () => {
    expect(() =>
      render(
        <MemoryRouter>
          <UnsavedChangesGuard when prompt={PROMPT} />
        </MemoryRouter>
      )
    ).not.toThrow();
  });
});
