import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { bedActions } from '../../../../src/components/beds/layout/bedActionItems';
import BedActionsMenu from '../../../../src/components/beds/layout/BedActionsMenu';
import '../../../../src/i18n/messages/beds';

const BLOCKED_REASON = 'Guarda los cambios';

async function openMenu({ disabled = false } = {}) {
  const calls = {
    onRotate: vi.fn(),
    onUnplace: vi.fn(),
    onEdit: vi.fn(),
    onDuplicateBed: vi.fn(),
    onDelete: vi.fn()
  };
  render(
    <BedActionsMenu
      itemName="Semillero"
      actions={bedActions({
        ...calls,
        duplicateBedDisabledReason: BLOCKED_REASON
      })}
      bedBox={{ minX: 100, minY: 50, maxX: 300, maxY: 200 }}
      container={{ width: 800, height: 600 }}
      disabled={disabled}
    />
  );
  const user = userEvent.setup();
  await user.click(
    screen.getByRole('button', { name: 'Acciones del bancal Semillero' })
  );
  return { user, calls };
}

function expectNoCalls(calls: Awaited<ReturnType<typeof openMenu>>['calls']) {
  Object.values(calls).forEach((call) => expect(call).not.toHaveBeenCalled());
}

describe('BedActionsMenu shortcuts', () => {
  it.each([
    ['r', 'onRotate'],
    ['u', 'onUnplace'],
    ['e', 'onEdit'],
    ['{Delete}', 'onDelete']
  ] as const)('runs the action of %s and closes', async (key, handler) => {
    const { user, calls } = await openMenu();

    await user.keyboard(key);

    expect(calls[handler]).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it.each(['r', '{Enter}'])(
    'returns the focus to its button after running an action with %s',
    async (key) => {
      const { user, calls } = await openMenu();

      await user.keyboard(key);

      expect(calls.onRotate).toHaveBeenCalledOnce();
      expect(
        screen.getByRole('button', { name: 'Acciones del bancal Semillero' })
      ).toHaveFocus();
    }
  );

  it('stays open without running a blocked action', async () => {
    const { user, calls } = await openMenu();

    await user.keyboard('d');

    expectNoCalls(calls);
    expect(screen.getByRole('menu')).toBeVisible();
  });

  it.each(['r', 'd'])(
    'keeps %s away from the browser while the menu shows it',
    async (key) => {
      await openMenu();

      const isUnhandled = fireEvent.keyDown(screen.getByRole('menu'), { key });

      expect(isUnhandled).toBe(false);
    }
  );

  it('runs nothing while the whole menu is disabled', async () => {
    const { user, calls } = await openMenu({ disabled: true });

    await user.keyboard('r');

    expectNoCalls(calls);
    expect(screen.getByRole('menu')).toBeVisible();
  });

  it.each([
    ['{ArrowDown}', 1],
    ['{ArrowUp}', 4],
    ['{End}', 4],
    ['{End}{Home}', 0]
  ])('keeps %s moving the focus', async (keys, index) => {
    const { user, calls } = await openMenu();

    await user.keyboard(keys);

    expect(screen.getAllByRole('menuitem')[index]).toHaveFocus();
    expectNoCalls(calls);
  });

  it.each(['{Tab}', '{Escape}'])('closes on %s', async (key) => {
    const { user, calls } = await openMenu();

    await user.keyboard(key);

    expect(screen.queryByRole('menu')).toBeNull();
    expectNoCalls(calls);
  });

  it('runs nothing on a key that the menu does not show', async () => {
    const { user, calls } = await openMenu();

    await user.keyboard('ptf1');

    expectNoCalls(calls);
    expect(screen.getByRole('menu')).toBeVisible();
  });
});
