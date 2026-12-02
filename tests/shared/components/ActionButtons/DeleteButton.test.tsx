import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DeleteButton } from '../../../../src/shared/components/ActionButtons';

describe('DeleteButton', () => {
  it('renders the default label with the danger variant', () => {
    render(<DeleteButton />);

    expect(screen.getByRole('button', { name: 'Eliminar' })).toHaveClass(
      'action-btn--danger'
    );
  });

  it('renders custom label when provided', () => {
    render(<DeleteButton label="Eliminar planta" />);

    expect(
      screen.getByRole('button', { name: 'Eliminar planta' })
    ).toBeInTheDocument();
  });

  it('uses ariaLabel as accessible name when provided', () => {
    render(<DeleteButton ariaLabel="Eliminar registro #42" />);

    expect(
      screen.getByRole('button', { name: 'Eliminar registro #42' })
    ).toBeInTheDocument();
  });

  it('displays loading label and disables button when isDeleting is true', () => {
    render(<DeleteButton isDeleting />);

    expect(
      screen.getByRole('button', { name: 'Eliminando...' })
    ).toBeDisabled();
  });

  it('displays custom loading label when isDeleting is true', () => {
    render(<DeleteButton isDeleting loadingLabel="Borrando..." />);

    expect(
      screen.getByRole('button', { name: 'Borrando...' })
    ).toBeInTheDocument();
  });

  it('announces the loading label instead of ariaLabel while deleting', () => {
    render(<DeleteButton isDeleting ariaLabel="Eliminar planta" />);

    expect(
      screen.getByRole('button', { name: 'Eliminando...' })
    ).toBeDisabled();
  });

  it('hides visible label in iconOnly mode while keeping accessible name', () => {
    render(<DeleteButton iconOnly ariaLabel="Eliminar elemento" />);

    const button = screen.getByRole('button', { name: 'Eliminar elemento' });
    expect(button).toHaveAttribute('title', 'Eliminar elemento');
    expect(screen.queryByText('Eliminar')).not.toBeInTheDocument();
  });

  it('applies compact size class when size is sm', () => {
    render(<DeleteButton size="sm" />);

    expect(screen.getByRole('button')).toHaveClass('action-btn--sm');
  });

  it('disables button when disabled prop is true', () => {
    render(<DeleteButton disabled />);

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('triggers onClick handler when clicked and not disabled', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<DeleteButton onClick={handleClick} />);

    await user.click(screen.getByRole('button'));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
