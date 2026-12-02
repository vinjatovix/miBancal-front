import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ActionButton } from '../../../../src/shared/components/ActionButtons';

describe('ActionButton', () => {
  it('renders the visible label with the default variant', () => {
    render(<ActionButton icon="description" label="Exportar" />);

    expect(screen.getByRole('button', { name: 'Exportar' })).not.toHaveClass(
      'action-btn--danger'
    );
    expect(screen.getByText('Exportar')).toBeInTheDocument();
  });

  it('uses ariaLabel as accessible name when provided', () => {
    render(
      <ActionButton
        icon="description"
        label="Exportar"
        ariaLabel="Exportar ficha en PDF"
      />
    );

    expect(
      screen.getByRole('button', { name: 'Exportar ficha en PDF' })
    ).toBeInTheDocument();
  });

  it('applies the danger variant class', () => {
    render(<ActionButton icon="delete" label="Borrar" variant="danger" />);

    expect(screen.getByRole('button', { name: 'Borrar' })).toHaveClass(
      'action-btn--danger'
    );
  });

  it('hides the visible label and exposes a title in iconOnly mode', () => {
    render(<ActionButton icon="description" label="Exportar" iconOnly />);

    const button = screen.getByRole('button', { name: 'Exportar' });
    expect(button).toHaveAttribute('title', 'Exportar');
    expect(screen.queryByText('Exportar')).not.toBeInTheDocument();
  });

  it('triggers onClick when clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <ActionButton icon="description" label="Exportar" onClick={onClick} />
    );

    await user.click(screen.getByRole('button', { name: 'Exportar' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
