import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../src/i18n/messages/beds';
import LayoutSelectionActionBar from '../../src/components/beds/layout/LayoutSelectionActionBar';
import LayoutKeyboardHelp from '../../src/pages/locations/LocationLayoutPage/components/LayoutKeyboardHelp';
import { expectNoAxeViolations } from '../test-utils/axe';

describe('layout shortcuts accessibility', () => {
  it('has no violations in the open help', async () => {
    const user = userEvent.setup();
    const { container } = render(<LayoutKeyboardHelp />);
    await user.click(screen.getByRole('button', { name: 'Atajos de teclado' }));
    const dialog = screen.getByRole('dialog', {
      name: 'Atajos de teclado del diseñador'
    });
    expect(
      within(dialog).getByRole('list', { name: 'Todo el plano' })
    ).toBeInTheDocument();

    await expectNoAxeViolations(container);
  });

  it('has no violations in the selection bar with its keys', async () => {
    const { container } = render(
      <LayoutSelectionActionBar
        count={2}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        onClear={vi.fn()}
        onRetire={vi.fn()}
        canRetire
        onCreateReminder={vi.fn()}
        onTransplant={vi.fn()}
      />
    );
    const bar = screen.getByRole('toolbar', { name: 'Acciones de selección' });
    expect(within(bar).getAllByRole('button')).toHaveLength(6);
    expect(bar.querySelectorAll('kbd')).toHaveLength(6);

    await expectNoAxeViolations(container);
  });
});
