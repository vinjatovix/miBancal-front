import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { I18nKey } from '../../../../../src/i18n/core/types';
import LayoutAddMenu from '../../../../../src/pages/locations/LocationLayoutPage/components/LayoutAddMenu';
import type { AddOption } from '../../../../../src/pages/locations/LocationLayoutPage/components/layoutAddOptions';
import Icon from '../../../../../src/shared/components/Icon/Icon';
import { ControlLockContext } from '../../../../../src/shared/hooks/controlLock';
import { toastStore } from '../../../../../src/shared/toast/toastStore';

const DIRTY_REASON = 'Guarda o descarta los cambios del plano antes de añadir.';

interface HarnessProps {
  readonly blockedReasonKey?: I18nKey | null;
  readonly onSelect?: (option: AddOption) => void;
}

function LayoutAddMenuHarness({
  blockedReasonKey = null,
  onSelect = vi.fn()
}: HarnessProps): ReactElement {
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  return (
    <LayoutAddMenu
      triggerRef={triggerRef}
      blockedReasonKey={blockedReasonKey}
      onSelect={onSelect}
    />
  );
}

describe('LayoutAddMenu', () => {
  beforeEach(() => {
    toastStore.clearToasts();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders a collapsed trigger that announces a menu popup', () => {
    render(<LayoutAddMenuHarness />);

    const trigger = screen.getByRole('button', { name: 'Añadir' });

    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows the plus glyph before the trigger label', () => {
    const { container: plusIcon } = render(<Icon name="add" decorative />);
    render(<LayoutAddMenuHarness />);

    const trigger = screen.getByRole('button', { name: 'Añadir' });
    const triggerIcon = trigger.querySelector('svg');

    expect(trigger.firstElementChild).toContainElement(triggerIcon);
    expect(triggerIcon?.innerHTML).toBe(
      plusIcon.querySelector('svg')?.innerHTML
    );
  });

  it('renders menu with two groups and four options when opened', async () => {
    const user = userEvent.setup();
    render(<LayoutAddMenuHarness />);
    const trigger = screen.getByRole('button', { name: 'Añadir' });

    await user.click(trigger);

    const menu = screen.getByRole('menu', { name: 'Añadir al plano' });
    const growingGroup = within(menu).getByRole('group', {
      name: 'Espacios de cultivo'
    });
    const structuresGroup = within(menu).getByRole('group', {
      name: 'Estructuras'
    });
    expect(
      within(growingGroup).getByRole('menuitem', { name: 'Bancal' })
    ).toBeInTheDocument();
    expect(
      within(growingGroup).getByRole('menuitem', {
        name: 'Maceta o contenedor'
      })
    ).toBeInTheDocument();
    expect(
      within(growingGroup).getByRole('menuitem', { name: 'Semillero' })
    ).toBeInTheDocument();
    expect(
      within(structuresGroup).getByRole('menuitem', { name: 'Invernadero' })
    ).toBeInTheDocument();
  });

  it('makes the menu container focusable', async () => {
    const user = userEvent.setup();
    render(<LayoutAddMenuHarness />);
    const trigger = screen.getByRole('button', { name: 'Añadir' });

    await user.click(trigger);

    const menu = screen.getByRole('menu', { name: 'Añadir al plano' });
    expect(menu).toHaveAttribute('tabindex', '-1');
  });

  describe.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
    ['ArrowDown', '{ArrowDown}']
  ])('trigger keyboard opening with %s', (_, key) => {
    it(`opens menu and focuses first option on ${key}`, async () => {
      const user = userEvent.setup();
      render(<LayoutAddMenuHarness />);
      const trigger = screen.getByRole('button', { name: 'Añadir' });

      trigger.focus();
      await user.keyboard(key);

      const firstOption = screen.getByRole('menuitem', { name: 'Bancal' });
      expect(document.activeElement).toBe(firstOption);
    });
  });

  describe('arrow key navigation in menu', () => {
    it('cycles forward through all options and loops back to first on ArrowDown', async () => {
      const user = userEvent.setup();
      render(<LayoutAddMenuHarness />);
      const trigger = screen.getByRole('button', { name: 'Añadir' });

      trigger.focus();
      await user.keyboard('{Enter}');
      await user.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(
        screen.getByRole('menuitem', { name: 'Maceta o contenedor' })
      );
      await user.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(
        screen.getByRole('menuitem', { name: 'Semillero' })
      );
      await user.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(
        screen.getByRole('menuitem', { name: 'Invernadero' })
      );
      await user.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(
        screen.getByRole('menuitem', { name: 'Bancal' })
      );
    });

    it('cycles backward through all options on ArrowUp', async () => {
      const user = userEvent.setup();
      render(<LayoutAddMenuHarness />);
      const trigger = screen.getByRole('button', { name: 'Añadir' });

      trigger.focus();
      await user.keyboard('{Enter}');
      await user.keyboard('{ArrowUp}');

      expect(document.activeElement).toBe(
        screen.getByRole('menuitem', { name: 'Invernadero' })
      );
    });

    it('jumps to first option on Home and to last option on End', async () => {
      const user = userEvent.setup();
      render(<LayoutAddMenuHarness />);
      const trigger = screen.getByRole('button', { name: 'Añadir' });

      trigger.focus();
      await user.keyboard('{Enter}');
      await user.keyboard('{End}');
      expect(document.activeElement).toBe(
        screen.getByRole('menuitem', { name: 'Invernadero' })
      );
      await user.keyboard('{Home}');
      expect(document.activeElement).toBe(
        screen.getByRole('menuitem', { name: 'Bancal' })
      );
    });
  });

  describe('closing menu', () => {
    it('closes menu and returns focus to trigger on Escape', async () => {
      const user = userEvent.setup();
      render(<LayoutAddMenuHarness />);
      const trigger = screen.getByRole('button', { name: 'Añadir' });

      await user.click(trigger);
      await user.keyboard('{Escape}');

      expect(
        screen.queryByRole('menu', { name: 'Añadir al plano' })
      ).not.toBeInTheDocument();
      expect(document.activeElement).toBe(trigger);
    });

    it('closes menu without returning focus to trigger on Tab', async () => {
      const user = userEvent.setup();
      render(
        <div>
          <button type="button">Before</button>
          <LayoutAddMenuHarness />
        </div>
      );
      const trigger = screen.getByRole('button', { name: 'Añadir' });

      await user.click(trigger);
      await user.keyboard('{Tab}');

      expect(
        screen.queryByRole('menu', { name: 'Añadir al plano' })
      ).not.toBeInTheDocument();
      expect(document.activeElement).not.toBe(trigger);
    });

    it('closes menu on click outside', async () => {
      const user = userEvent.setup();
      render(
        <div>
          <button type="button">Outside element</button>
          <LayoutAddMenuHarness />
        </div>
      );
      const trigger = screen.getByRole('button', { name: 'Añadir' });
      const outside = screen.getByRole('button', { name: 'Outside element' });

      await user.click(trigger);
      expect(
        screen.getByRole('menu', { name: 'Añadir al plano' })
      ).toBeInTheDocument();
      await user.click(outside);

      expect(
        screen.queryByRole('menu', { name: 'Añadir al plano' })
      ).not.toBeInTheDocument();
    });
  });

  it.each([
    [{ bottom: 40, right: 900 }, '44px', '124px'],
    [{ bottom: 40, right: 1020 }, '44px', '8px']
  ])(
    'places the open menu under the trigger with %o',
    async (triggerBox, top, right) => {
      const user = userEvent.setup();
      render(<LayoutAddMenuHarness />);
      const trigger = screen.getByRole('button', { name: 'Añadir' });
      trigger.getBoundingClientRect = () =>
        new DOMRect(triggerBox.right - 100, triggerBox.bottom - 32, 100, 32);

      await user.click(trigger);

      const dropdown = screen.getByRole('menu', {
        name: 'Añadir al plano'
      }).parentElement;
      expect(window.innerWidth).toBe(1024);
      expect(dropdown?.style.getPropertyValue('--add-menu-top')).toBe(top);
      expect(dropdown?.style.getPropertyValue('--add-menu-right')).toBe(right);
    }
  );

  it('keeps the whole menu on the screen when the trigger is near the left edge', async () => {
    vi.stubGlobal('innerWidth', 360);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(230);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(150, 100, 34, 40)
    );
    const user = userEvent.setup();
    const { container } = render(<LayoutAddMenuHarness />);

    await user.click(screen.getByRole('button', { name: 'Añadir' }));

    const dropdown = container.querySelector<HTMLElement>(
      '.layout-add-menu__dropdown'
    );
    expect(dropdown?.style.getPropertyValue('--add-menu-right')).toBe('122px');
  });

  it('calls onSelect and closes menu when selecting an enabled option', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<LayoutAddMenuHarness onSelect={onSelect} />);
    const trigger = screen.getByRole('button', { name: 'Añadir' });

    await user.click(trigger);
    const containerOption = screen.getByRole('menuitem', {
      name: 'Maceta o contenedor'
    });
    await user.click(containerOption);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('container');
    expect(
      screen.queryByRole('menu', { name: 'Añadir al plano' })
    ).not.toBeInTheDocument();
  });

  it('keeps layout shortcuts from seeing keys pressed inside the menu', async () => {
    const user = userEvent.setup();
    const windowKeyDown = vi.fn();
    window.addEventListener('keydown', windowKeyDown);
    render(<LayoutAddMenuHarness />);

    await user.click(screen.getByRole('button', { name: 'Añadir' }));
    await user.keyboard('{Escape}');

    window.removeEventListener('keydown', windowKeyDown);
    expect(windowKeyDown).not.toHaveBeenCalled();
  });

  describe('when adding is blocked', () => {
    afterEach(() => {
      toastStore.clearToasts();
    });

    it('marks the four options as unavailable and describes them with the visible reason', async () => {
      const user = userEvent.setup();
      render(
        <LayoutAddMenuHarness blockedReasonKey="bed.layout.add_menu.disabled_dirty" />
      );

      await user.click(screen.getByRole('button', { name: 'Añadir' }));

      const options = screen.getAllByRole('menuitem');
      expect(options).toHaveLength(4);
      expect(screen.getByText(DIRTY_REASON)).toBeVisible();
      options.forEach((option) => {
        expect(option).toHaveAttribute('aria-disabled', 'true');
        expect(option).toHaveAccessibleDescription(DIRTY_REASON);
      });
    });

    it('closes the menu and shows the reason in a notice instead of selecting', async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      render(
        <LayoutAddMenuHarness
          blockedReasonKey="bed.layout.add_menu.disabled_dirty"
          onSelect={onSelect}
        />
      );

      await user.click(screen.getByRole('button', { name: 'Añadir' }));
      await user.click(screen.getByRole('menuitem', { name: 'Invernadero' }));

      expect(onSelect).toHaveBeenCalledTimes(0);
      expect(
        screen.queryByRole('menu', { name: 'Añadir al plano' })
      ).not.toBeInTheDocument();
      expect(toastStore.getSnapshot().map((toast) => toast.message)).toEqual([
        DIRTY_REASON
      ]);
    });

    it('lets the keyboard reach the options and close the menu with Escape', async () => {
      const user = userEvent.setup();
      render(
        <LayoutAddMenuHarness blockedReasonKey="bed.layout.add_menu.disabled_dirty" />
      );
      const trigger = screen.getByRole('button', { name: 'Añadir' });

      trigger.focus();
      await user.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(
        screen.getByRole('menuitem', { name: 'Bancal' })
      );
      await user.keyboard('{Escape}');

      expect(
        screen.queryByRole('menu', { name: 'Añadir al plano' })
      ).not.toBeInTheDocument();
      expect(document.activeElement).toBe(trigger);
    });
  });

  describe('while the plan is saved', () => {
    function renderMenu(isLocked: boolean): ReactElement {
      return (
        <ControlLockContext value={isLocked}>
          <LayoutAddMenuHarness />
        </ControlLockContext>
      );
    }

    it('shows the trigger as inactive and does not open with a click or the keyboard', async () => {
      const user = userEvent.setup();
      render(renderMenu(true));
      const trigger = screen.getByRole('button', { name: 'Añadir' });

      await user.click(trigger);
      await user.keyboard('{Enter}{ArrowDown}');

      expect(trigger).toHaveAttribute('aria-disabled', 'true');
      expect(trigger).toHaveFocus();
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('closes the open menu and returns the focus to the trigger', async () => {
      const user = userEvent.setup();
      const { rerender } = render(renderMenu(false));
      const trigger = screen.getByRole('button', { name: 'Añadir' });
      await user.click(trigger);

      rerender(renderMenu(true));

      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });
  });
});
