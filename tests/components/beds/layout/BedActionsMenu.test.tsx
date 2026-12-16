import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import BedActionsMenu from '../../../../src/components/beds/layout/BedActionsMenu';
import { greenhouseActions } from '../../../../src/components/beds/layout/greenhouseActionItems';
import {
  bedActions,
  type BedActionHandlers
} from '../../../../src/components/beds/layout/bedActionItems';
import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/beds';

const TRIGGER_NAME = 'Acciones del bancal Semillero';
const ACTION_NAMES = [
  t('bed.layout.rotate_action'),
  t('bed.layout.unplace_bed'),
  t('bed.layout.edit_bed_action'),
  t('bed.duplicate.action'),
  t('bed.layout.view_bed_anomalies'),
  t('bed.layout.delete_bed_action')
];

function allHandlers() {
  return {
    onRotate: vi.fn(),
    onUnplace: vi.fn(),
    onEdit: vi.fn(),
    onDuplicateBed: vi.fn(),
    onViewAnomalies: vi.fn(),
    onDelete: vi.fn()
  };
}

type MenuTestProps = BedActionHandlers &
  Partial<Pick<ComponentProps<typeof BedActionsMenu>, 'disabled'>>;

function renderMenu({ disabled, ...handlers }: MenuTestProps) {
  const user = userEvent.setup();
  const view = render(
    <div>
      <p>fuera</p>
      <BedActionsMenu
        itemName="Semillero"
        actions={bedActions(handlers)}
        bedBox={{ minX: 100, minY: 50, maxX: 300, maxY: 200 }}
        container={{ width: 800, height: 600 }}
        disabled={disabled}
      />
    </div>
  );
  return { user, ...view };
}

function trigger(): HTMLElement {
  return screen.getByRole('button', { name: TRIGGER_NAME });
}

async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  await user.click(trigger());
  return screen.getByRole('menu');
}

describe('BedActionsMenu', () => {
  it('renders a closed menu button named after the bed', () => {
    renderMenu(allHandlers());

    expect(trigger()).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('lists the six actions vertically in their order', async () => {
    const { user } = renderMenu(allHandlers());

    const menu = await openMenu(user);

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(menu).toHaveAccessibleName(t('bed.layout.floating_actions_label'));
    const items = within(menu).getAllByRole('menuitem');
    expect(items).toHaveLength(ACTION_NAMES.length);
    items.forEach((item, index) => {
      expect(item).toHaveAccessibleName(ACTION_NAMES[index]);
    });
  });

  it('shows the R and U shortcuts in keyboard elements', async () => {
    const { user } = renderMenu(allHandlers());
    await openMenu(user);

    const rotate = screen.getByRole('menuitem', { name: ACTION_NAMES[0] });
    const unplace = screen.getByRole('menuitem', { name: ACTION_NAMES[1] });

    expect(within(rotate).getByText('R').tagName).toBe('KBD');
    expect(within(unplace).getByText('U').tagName).toBe('KBD');
  });

  it('closes with Escape and gives the focus back to the trigger', async () => {
    const { user } = renderMenu(allHandlers());
    await openMenu(user);

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it('opens with the arrow down key on the first action and moves with the arrows, Home and End', async () => {
    const { user } = renderMenu(allHandlers());
    trigger().focus();

    await user.keyboard('{ArrowDown}');
    const items = screen.getAllByRole('menuitem');
    expect(items[0]).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(items[1]).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(items[5]).toHaveFocus();
    await user.keyboard('{Home}');
    expect(items[0]).toHaveFocus();
    await user.keyboard('{End}');
    expect(items[5]).toHaveFocus();
  });

  it.each(['{Enter}', ' '])(
    'runs the focused action once with %s',
    async (key) => {
      const handlers = allHandlers();
      const { user } = renderMenu(handlers);
      trigger().focus();
      await user.keyboard('{ArrowDown}');

      await user.keyboard(key);

      expect(handlers.onRotate).toHaveBeenCalledTimes(1);
    }
  );

  it('shows why duplicating is not available and does not run it', async () => {
    const reason = 'El bancal tiene cambios sin guardar.';
    const handlers = allHandlers();
    const { user } = renderMenu({
      ...handlers,
      duplicateBedDisabledReason: reason
    });
    await openMenu(user);

    const duplicate = screen.getByRole('menuitem', { name: ACTION_NAMES[3] });
    await user.click(duplicate);

    expect(duplicate).toHaveAttribute('aria-disabled', 'true');
    expect(duplicate).toHaveAccessibleDescription(reason);
    expect(screen.getByText(reason)).toBeVisible();
    expect(handlers.onDuplicateBed).not.toHaveBeenCalled();
  });

  it('closes after running an action', async () => {
    const handlers = allHandlers();
    const { user } = renderMenu(handlers);
    await openMenu(user);

    await user.click(screen.getByRole('menuitem', { name: ACTION_NAMES[2] }));

    expect(handlers.onEdit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes when the user presses outside the menu', async () => {
    const { user } = renderMenu(allHandlers());
    await openMenu(user);

    await user.click(screen.getByText('fuera'));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('does not paint an action without handler', async () => {
    const { user } = renderMenu({ onViewAnomalies: vi.fn() });

    const menu = await openMenu(user);

    expect(within(menu).getAllByRole('menuitem')).toHaveLength(1);
    expect(
      within(menu).getByRole('menuitem', { name: ACTION_NAMES[4] })
    ).toBeInTheDocument();
  });

  it('marks every action as not available when the menu is disabled', async () => {
    const handlers = allHandlers();
    const { user } = renderMenu({ ...handlers, disabled: true });
    await openMenu(user);

    for (const item of screen.getAllByRole('menuitem')) {
      expect(item).toHaveAttribute('aria-disabled', 'true');
    }
    await user.click(screen.getByRole('menuitem', { name: ACTION_NAMES[5] }));
    expect(handlers.onDelete).not.toHaveBeenCalled();
  });
});

describe('BedActionsMenu with greenhouse actions', () => {
  it('names the trigger after the greenhouse and lists its actions', async () => {
    const user = userEvent.setup();
    const onRotate = vi.fn();
    render(
      <BedActionsMenu
        itemName="Norte"
        triggerLabel="Acciones de Norte"
        actions={greenhouseActions({
          placed: true,
          writeDisabledReason: 'Guarda o descarta los cambios.',
          onEdit: vi.fn(),
          onRotate,
          onUnplace: vi.fn(),
          onDelete: vi.fn()
        })}
        bedBox={{ minX: 100, minY: 50, maxX: 300, maxY: 200 }}
        container={{ width: 800, height: 600 }}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Acciones de Norte' }));
    const menu = screen.getByRole('menu');

    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map(
          (item) =>
            item.querySelector('.bed-actions-menu__text > span')?.textContent
        )
    ).toEqual(['Editar', 'Girar', 'Sacar del plano', 'Borrar']);
    expect(
      within(menu).getByRole('menuitem', { name: /^Editar/ })
    ).toHaveAttribute('aria-disabled', 'true');

    await user.click(within(menu).getByRole('menuitem', { name: /^Girar/ }));
    expect(onRotate).toHaveBeenCalledTimes(1);
  });

  it('offers place instead of rotate and unplace for an unplaced greenhouse', async () => {
    const user = userEvent.setup();
    render(
      <BedActionsMenu
        itemName="Norte"
        actions={greenhouseActions({
          placed: false,
          onEdit: vi.fn(),
          onRotate: vi.fn(),
          onPlace: vi.fn(),
          onDelete: vi.fn()
        })}
        bedBox={{ minX: 0, minY: 0, maxX: 10, maxY: 10 }}
        container={{ width: 800, height: 600 }}
      />
    );

    await user.click(screen.getByRole('button'));

    expect(
      within(screen.getByRole('menu'))
        .getAllByRole('menuitem')
        .map((item) => item.textContent)
    ).toEqual(['Editar', 'Colocar', 'Borrar']);
  });
});
