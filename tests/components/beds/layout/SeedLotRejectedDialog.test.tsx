import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SeedLotRejectedDialog, {
  type RejectedLotDialogItem
} from '../../../../src/components/beds/layout/SeedLotRejectedDialog';
import '../../../../src/i18n/messages/seeds';

describe('SeedLotRejectedDialog', () => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();

  const items: readonly RejectedLotDialogItem[] = [
    {
      lotId: 'lot-rejected-1',
      plantName: 'Tomate',
      availableLots: [
        {
          id: 'lot-available-1',
          label: 'Tomate Raf · 2026',
          expiry: 'Caduca el 31 de diciembre'
        },
        { id: 'lot-available-2', label: 'Tomate Cherry · 2025' }
      ]
    },
    {
      lotId: 'lot-rejected-2',
      plantName: 'Pimiento',
      availableLots: [{ id: 'lot-available-3', label: 'Padrón · 2026' }]
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when closed', () => {
    render(
      <SeedLotRejectedDialog
        isOpen={false}
        items={items}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(
      screen.queryByText('Lote de semilla no disponible')
    ).not.toBeInTheDocument();
  });

  it('renders a selector for each rejected lot with Ninguno and available choices', () => {
    render(
      <SeedLotRejectedDialog
        isOpen={true}
        items={items}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    expect(
      screen.getByText('Lote de semilla no disponible')
    ).toBeInTheDocument();

    const selects = screen.getAllByRole('combobox');
    expect(selects).toHaveLength(2);
    expect(screen.getByLabelText('Tomate')).toBeInTheDocument();
    expect(screen.getByLabelText('Pimiento')).toBeInTheDocument();
  });

  it('calls onConfirm with chosen replacements or null for Ninguno', () => {
    render(
      <SeedLotRejectedDialog
        isOpen={true}
        items={items}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'lot-available-1' } });

    expect(selects[0]).toHaveAccessibleDescription('Caduca el 31 de diciembre');
    expect(selects[1]).not.toHaveAccessibleDescription();
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    const replacements = onConfirm.mock.calls[0][0] as ReadonlyMap<
      string,
      string | null
    >;
    expect(replacements.get('lot-rejected-1')).toBe('lot-available-1');
    expect(replacements.get('lot-rejected-2')).toBeNull();
  });

  it('calls onCancel when clicking cancel', () => {
    render(
      <SeedLotRejectedDialog
        isOpen={true}
        items={items}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
