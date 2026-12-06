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
});
