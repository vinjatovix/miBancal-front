import { act, render, screen, waitFor } from '@testing-library/react';
import {
  createMemoryRouter,
  RouterProvider,
  useBlocker,
  type BlockerFunction
} from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useSettledNavigate } from '../../../src/shared/observability/useReportedNavigate';
import {
  getUnexpectedErrorReports,
  silenceConsoleError
} from '../../test-utils/unexpectedErrorReports';

const NEVER_BLOCK: BlockerFunction = () => false;

function renderOrigin(blocker: BlockerFunction = NEVER_BLOCK) {
  const onOpen = vi.fn<(textOnScreen: string | null) => void>();
  function Origin() {
    const navigate = useSettledNavigate('navigation-test');
    useBlocker(blocker);
    async function open() {
      await Promise.resolve();
      await navigate('/next');
      onOpen(document.body.textContent);
    }
    return <button onClick={() => void open()}>Open</button>;
  }
  const router = createMemoryRouter([
    { path: '/', element: <Origin /> },
    { path: '/next', element: <p>Destination</p> }
  ]);
  render(<RouterProvider router={router} />);
  return onOpen;
}

describe('useSettledNavigate', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('settles once the new route is on screen', async () => {
    const onOpen = renderOrigin();

    act(() => screen.getByRole('button', { name: 'Open' }).click());

    await waitFor(() => expect(onOpen).toHaveBeenCalledOnce());
    expect(onOpen).toHaveBeenCalledWith('Destination');
  });

  it('reports a failed navigation and settles', async () => {
    const consoleError = silenceConsoleError();
    const onOpen = renderOrigin(() => {
      throw new Error('Broken blocker');
    });

    act(() => screen.getByRole('button', { name: 'Open' }).click());

    await waitFor(() => expect(onOpen).toHaveBeenCalledOnce());
    expect(getUnexpectedErrorReports(consoleError)).toEqual([
      expect.objectContaining({ section: 'navigation-test' })
    ]);
  });
});
