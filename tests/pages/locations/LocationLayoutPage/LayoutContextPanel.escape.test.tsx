import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import LayoutContextPanel from '../../../../src/pages/locations/LocationLayoutPage/components/LayoutContextPanel';
import { CONTEXT_PANEL_VARIANTS } from '../../../../src/pages/locations/LocationLayoutPage/components/contextPanelVariants';

function renderPanel(isMobileSheet: boolean, closesOnEscape = false) {
  const onRequestClose = vi.fn();
  render(
    <LayoutContextPanel
      open
      variant={CONTEXT_PANEL_VARIANTS.palette}
      isMobileSheet={isMobileSheet}
      closesOnEscape={closesOnEscape}
      onRequestClose={onRequestClose}
    >
      <button type="button">Primero</button>
      <button type="button">Segundo</button>
    </LayoutContextPanel>
  );
  return { user: userEvent.setup(), onRequestClose };
}

describe('LayoutContextPanel on Escape', () => {
  it.each([true, false])(
    'ignores it when it does not close on Escape, with the sheet layout set to %s',
    async (isMobileSheet) => {
      const { user, onRequestClose } = renderPanel(isMobileSheet);

      await user.keyboard('{Escape}');

      expect(onRequestClose).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Primero' })).toBeVisible();
    }
  );

  it('leaves Escape to an open modal dialog', async () => {
    const { user, onRequestClose } = renderPanel(false, true);
    const dialog = document.createElement('div');
    dialog.setAttribute('aria-modal', 'true');
    document.body.append(dialog);

    await user.keyboard('{Escape}');
    expect(onRequestClose).not.toHaveBeenCalled();

    dialog.remove();
    await user.keyboard('{Escape}');
    expect(onRequestClose).toHaveBeenCalledOnce();
  });

  it('keeps the sheet open when Escape closes a dialog before reaching it', async () => {
    const dialog = document.createElement('div');
    dialog.setAttribute('aria-modal', 'true');
    document.body.append(dialog);
    window.addEventListener('keydown', () => dialog.remove(), { once: true });
    const { user, onRequestClose } = renderPanel(true, true);

    await user.keyboard('{Escape}');
    expect(dialog).not.toBeInTheDocument();
    expect(onRequestClose).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(onRequestClose).toHaveBeenCalledOnce();
  });

  it('keeps Tab inside the sheet', async () => {
    const { user } = renderPanel(true);
    screen.getByRole('button', { name: 'Segundo' }).focus();

    await user.tab();

    expect(screen.getByRole('button', { name: 'Primero' })).toHaveFocus();
  });
});
