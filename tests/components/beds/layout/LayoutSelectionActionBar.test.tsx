import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import LayoutSelectionActionBar, {
  type LayoutSelectionActionBarProps
} from '../../../../src/components/beds/layout/LayoutSelectionActionBar';

function renderBar(overrides: Partial<LayoutSelectionActionBarProps> = {}) {
  const props: LayoutSelectionActionBarProps = {
    count: 1,
    onDuplicate: vi.fn(),
    onDelete: vi.fn(),
    onClear: vi.fn(),
    selectedCrops: [{ name: 'Tomate', status: 'planted' }],
    onChangeCropStatus: vi.fn(),
    ...overrides
  };
  render(<LayoutSelectionActionBar {...props} />);
  return props;
}

function queryStatusControl() {
  return screen.queryByRole('combobox', { name: 'Estado de Tomate' });
}

describe('LayoutSelectionActionBar', () => {
  it('shows the growth status control with a single selected crop', async () => {
    const user = userEvent.setup();
    const props = renderBar();

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Estado de Tomate' }),
      'growing'
    );

    expect(props.onChangeCropStatus).toHaveBeenCalledExactlyOnceWith('growing');
  });

  it('shows one growth status control for several selected crops', () => {
    renderBar({
      count: 2,
      selectedCrops: [
        { name: 'Tomate', status: 'planted' },
        { name: 'Lechuga', status: 'growing' }
      ]
    });

    expect(
      screen.getByRole('combobox', { name: 'Estado de 2 cultivos' })
    ).toBeInTheDocument();
  });

  it('shows the count as text without a panel to open', () => {
    renderBar({ count: 3 });

    expect(screen.getByText('3 plantas seleccionadas')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /3 cultivos/ })
    ).not.toBeInTheDocument();
  });

  it.each([
    { opensDialog: true, isExpanded: false, popup: 'dialog' },
    { opensDialog: false, isExpanded: true, popup: null }
  ])(
    'toggles the crop details with the count when the dialog is $opensDialog',
    async ({ opensDialog, isExpanded, popup }) => {
      const onToggle = vi.fn();
      renderBar({
        count: 3,
        detailsToggle: { isExpanded, opensDialog, onToggle }
      });
      const count = screen.getByRole('button', {
        name: '3 cultivos Ver y corregir sus datos'
      });

      expect(count).toHaveAttribute('aria-expanded', String(isExpanded));
      expect(count.getAttribute('aria-haspopup')).toBe(popup);
      await userEvent.setup().click(count);

      expect(onToggle).toHaveBeenCalledTimes(1);
    }
  );

  it('hides the growth status control without a selection', () => {
    renderBar({ count: 0, selectedCrops: [] });

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('hides the growth status control without the selected crops', () => {
    renderBar({ selectedCrops: undefined });

    expect(queryStatusControl()).not.toBeInTheDocument();
  });

  it('hides the growth status control without a status handler', () => {
    renderBar({ onChangeCropStatus: undefined });

    expect(queryStatusControl()).not.toBeInTheDocument();
  });

  it('disables the growth status control while saving', () => {
    renderBar({ disabled: true });

    expect(queryStatusControl()).toBeDisabled();
  });

  it('keeps duplicate, delete and clear working', async () => {
    const user = userEvent.setup();
    const props = renderBar();

    await user.click(screen.getByRole('button', { name: /Duplicar/ }));
    await user.click(screen.getByRole('button', { name: /Eliminar/ }));
    await user.click(screen.getByRole('button', { name: /Limpiar/ }));

    expect(props.onDuplicate).toHaveBeenCalledTimes(1);
    expect(props.onDelete).toHaveBeenCalledTimes(1);
    expect(props.onClear).toHaveBeenCalledTimes(1);
  });

  it('offers retiring the selection between the status control and duplicate', async () => {
    const user = userEvent.setup();
    const onRetire = vi.fn();
    renderBar({ canRetire: true, onRetire });

    const retire = screen.getByRole('button', {
      name: 'Retirar del bancal (fin de ciclo)'
    });
    const duplicate = screen.getByRole('button', { name: /Duplicar/ });
    const status = screen.getByRole('combobox', { name: 'Estado de Tomate' });
    expect(status.compareDocumentPosition(retire)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
    expect(retire.compareDocumentPosition(duplicate)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );

    await user.click(retire);
    expect(onRetire).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['nothing can be retired', { canRetire: false, onRetire: vi.fn() }],
    ['there is no retire handler', { canRetire: true }]
  ])('hides the retire action when %s', (_label, overrides) => {
    renderBar(overrides);

    expect(
      screen.queryByRole('button', { name: /Retirar del bancal/ })
    ).not.toBeInTheDocument();
  });

  it('opens the reminder for the selection', async () => {
    const user = userEvent.setup();
    const onCreateReminder = vi.fn();
    renderBar({ onCreateReminder });

    await user.click(
      screen.getByRole('button', { name: 'Crear recordatorio' })
    );

    expect(onCreateReminder).toHaveBeenCalledTimes(1);
  });

  it('keeps a blocked reminder action reachable and explains why', async () => {
    const user = userEvent.setup();
    const onCreateReminder = vi.fn();
    const reason =
      'Para crear un recordatorio, selecciona plantas de un solo bancal.';
    renderBar({ onCreateReminder, reminderBlockedReason: reason });

    const button = screen.getByRole('button', { name: 'Crear recordatorio' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toBeDisabled();
    expect(button).toHaveAccessibleDescription(reason);

    await user.click(button);
    expect(onCreateReminder).not.toHaveBeenCalled();
  });

  it.each([
    ['without a selection', { count: 0, onCreateReminder: vi.fn() }],
    ['without a reminder handler', { count: 1, onCreateReminder: undefined }]
  ])('hides the reminder action %s', (_label, overrides) => {
    renderBar(overrides);

    expect(
      screen.queryByRole('button', { name: 'Crear recordatorio' })
    ).not.toBeInTheDocument();
  });

  it('describes delete as the action for crops placed by mistake', () => {
    renderBar();

    const remove = screen.getByRole('button', {
      name: 'Eliminar seleccionadas'
    });
    expect(remove).toHaveAccessibleDescription(
      'Para cultivos puestos por error. No cuenta para la rotación.'
    );
    expect(remove).toHaveAttribute(
      'title',
      'Para cultivos puestos por error. No cuenta para la rotación.'
    );
  });
});

describe('LayoutSelectionActionBar transplant button', () => {
  const REASON = 'Guarda o descarta los cambios antes de trasplantar';

  it('hides the transplant button without onTransplant', () => {
    renderBar();

    expect(
      screen.queryByRole('button', { name: 'Trasplantar' })
    ).not.toBeInTheDocument();
  });

  it('disables the transplant button with the bar', () => {
    renderBar({ onTransplant: vi.fn(), disabled: true });

    expect(screen.getByRole('button', { name: 'Trasplantar' })).toBeDisabled();
  });

  it('shows the transplant button with onTransplant', () => {
    renderBar({ onTransplant: vi.fn() });

    expect(
      screen.getByRole('button', { name: 'Trasplantar' })
    ).toBeInTheDocument();
  });

  it('marks a blocked transplant with title and description', () => {
    renderBar({ onTransplant: vi.fn(), transplantBlockedReason: REASON });

    const button = screen.getByRole('button', { name: 'Trasplantar' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('title', REASON);
    expect(button).toHaveAccessibleDescription(REASON);
  });

  it('does not transplant on a blocked click', async () => {
    const user = userEvent.setup();
    const onTransplant = vi.fn();
    renderBar({ onTransplant, transplantBlockedReason: REASON });

    await user.click(screen.getByRole('button', { name: 'Trasplantar' }));

    expect(onTransplant).not.toHaveBeenCalled();
  });

  it('transplants once on a free click', async () => {
    const user = userEvent.setup();
    const onTransplant = vi.fn();
    renderBar({ onTransplant });

    await user.click(screen.getByRole('button', { name: 'Trasplantar' }));

    expect(onTransplant).toHaveBeenCalledTimes(1);
  });
});
