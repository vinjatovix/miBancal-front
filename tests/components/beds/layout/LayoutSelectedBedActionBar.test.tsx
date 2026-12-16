import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  bedActions,
  type BedActionHandlers
} from '../../../../src/components/beds/layout/bedActionItems';
import { greenhouseActions } from '../../../../src/components/beds/layout/greenhouseActionItems';
import LayoutSelectedBedActionBarBase from '../../../../src/components/beds/layout/LayoutSelectedBedActionBar';

interface BarTestProps extends BedActionHandlers {
  readonly itemName?: string;
  readonly onDeselect: () => void;
  readonly disabled?: boolean;
}

function LayoutSelectedBedActionBar({
  itemName = 'Bancal Nabizas',
  onDeselect,
  disabled,
  ...handlers
}: BarTestProps) {
  return (
    <LayoutSelectedBedActionBarBase
      itemName={itemName}
      actions={bedActions(handlers)}
      onDeselect={onDeselect}
      disabled={disabled}
    />
  );
}

function buildProps(overrides: Partial<BarTestProps> = {}): BarTestProps {
  return {
    onRotate: vi.fn(),
    onUnplace: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    onDeselect: vi.fn(),
    disabled: false,
    ...overrides
  };
}

describe('LayoutSelectedBedActionBar', () => {
  it('renders the selected bed name with title attribute', () => {
    render(<LayoutSelectedBedActionBar {...buildProps()} />);

    const nameElement = screen.getByText('Bancal Nabizas');
    expect(nameElement).toBeInTheDocument();
    expect(nameElement).toHaveAttribute('title', 'Bancal Nabizas');
  });

  it('renders toolbar with accessible role and label', () => {
    render(<LayoutSelectedBedActionBar {...buildProps()} />);

    expect(
      screen.getByRole('toolbar', { name: 'Acciones de selección' })
    ).toBeInTheDocument();
  });

  it('invokes onRotate when clicking rotate button', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<LayoutSelectedBedActionBar {...props} />);

    await user.click(screen.getByRole('button', { name: 'Rotar bancal' }));

    expect(props.onRotate).toHaveBeenCalledTimes(1);
  });

  it('invokes onUnplace when clicking unplace button', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<LayoutSelectedBedActionBar {...props} />);

    await user.click(
      screen.getByRole('button', { name: 'Devolver a sin colocar' })
    );

    expect(props.onUnplace).toHaveBeenCalledTimes(1);
  });

  it('invokes onEdit when clicking edit button', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<LayoutSelectedBedActionBar {...props} />);

    await user.click(screen.getByRole('button', { name: 'Editar bancal' }));

    expect(props.onEdit).toHaveBeenCalledTimes(1);
  });

  it('invokes onDelete when clicking delete button', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<LayoutSelectedBedActionBar {...props} />);

    await user.click(screen.getByRole('button', { name: 'Eliminar bancal' }));

    expect(props.onDelete).toHaveBeenCalledTimes(1);
  });

  it('invokes onDeselect when clicking close button', async () => {
    const user = userEvent.setup();
    const props = buildProps();
    render(<LayoutSelectedBedActionBar {...props} />);

    await user.click(
      screen.getByRole('button', { name: 'Deseleccionar bancal' })
    );

    expect(props.onDeselect).toHaveBeenCalledTimes(1);
  });

  it('disables all action buttons when disabled is true', () => {
    render(<LayoutSelectedBedActionBar {...buildProps({ disabled: true })} />);

    for (const button of screen.getAllByRole('button')) {
      expect(button).toBeDisabled();
    }
  });

  it('invokes onViewAnomalies when clicking the bed outlook action', async () => {
    const user = userEvent.setup();
    const props = buildProps({ onViewAnomalies: vi.fn() });
    render(<LayoutSelectedBedActionBar {...props} />);

    await user.click(
      screen.getByRole('button', {
        name: 'Ver plagas y enfermedades de este bancal'
      })
    );

    expect(props.onViewAnomalies).toHaveBeenCalledTimes(1);
  });

  it.each([
    'Rotar bancal',
    'Devolver a sin colocar',
    'Editar bancal',
    'Eliminar bancal'
  ])('omits the %s action when its handler is not provided', (name) => {
    render(
      <LayoutSelectedBedActionBar
        onDeselect={vi.fn()}
        onViewAnomalies={vi.fn()}
      />
    );

    expect(
      screen.queryByRole('button', { name: new RegExp(name, 'i') })
    ).not.toBeInTheDocument();
  });

  it('shows the duplicate action only when onDuplicate is provided', async () => {
    const user = userEvent.setup();
    const onDuplicate = vi.fn();
    const { rerender } = render(
      <LayoutSelectedBedActionBar {...buildProps()} />
    );
    expect(
      screen.queryByRole('button', { name: 'Duplicar bancal' })
    ).not.toBeInTheDocument();

    rerender(
      <LayoutSelectedBedActionBar
        {...buildProps({ onDuplicateBed: onDuplicate })}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Duplicar bancal' }));

    expect(onDuplicate).toHaveBeenCalledTimes(1);
  });

  it('disables the duplicate action with an accessible reason', () => {
    render(
      <LayoutSelectedBedActionBar
        {...buildProps({
          onDuplicateBed: vi.fn(),
          duplicateBedDisabledReason: 'Guarda los cambios antes de duplicar.'
        })}
      />
    );

    const action = screen.getByRole('button', { name: 'Duplicar bancal' });
    expect(action).toBeDisabled();
    expect(action).toHaveAccessibleDescription(
      'Guarda los cambios antes de duplicar.'
    );
  });

  describe('with greenhouse actions', () => {
    function renderGreenhouseBar(writeDisabledReason?: string) {
      const handlers = {
        onEdit: vi.fn(),
        onRotate: vi.fn(),
        onUnplace: vi.fn(),
        onDelete: vi.fn()
      };
      render(
        <LayoutSelectedBedActionBarBase
          itemName="Norte"
          kind="greenhouse"
          actions={greenhouseActions({
            placed: true,
            writeDisabledReason,
            ...handlers
          })}
          onDeselect={vi.fn()}
        />
      );
      return handlers;
    }

    it('offers the greenhouse actions in order', () => {
      renderGreenhouseBar();

      expect(
        screen
          .getAllByRole('button')
          .map((button) => button.getAttribute('aria-label'))
      ).toEqual([
        'Editar',
        'Girar',
        'Sacar del plano',
        'Borrar',
        'Deseleccionar invernadero'
      ]);
    });

    it('runs the chosen greenhouse action', async () => {
      const user = userEvent.setup();
      const handlers = renderGreenhouseBar();

      await user.click(screen.getByRole('button', { name: 'Girar' }));

      expect(handlers.onRotate).toHaveBeenCalledTimes(1);
    });

    it('disables edit and delete with their reason but keeps rotate', () => {
      renderGreenhouseBar('Guarda o descarta los cambios.');

      for (const name of ['Editar', 'Borrar']) {
        const button = screen.getByRole('button', { name });
        expect(button).toBeDisabled();
        expect(button).toHaveAccessibleDescription(
          'Guarda o descarta los cambios.'
        );
      }
      expect(screen.getByRole('button', { name: 'Girar' })).toBeEnabled();
    });
  });
});
