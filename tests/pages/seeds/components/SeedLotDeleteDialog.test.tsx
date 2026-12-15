import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SeedLotDeleteDialog from '../../../../src/pages/seeds/components/SeedLotDeleteDialog/SeedLotDeleteDialog';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';

describe('SeedLotDeleteDialog', () => {
  it('does not render when lot is null', () => {
    const { container } = render(
      <SeedLotDeleteDialog
        isOpen={true}
        lot={null}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('renders confirmation prompt stating sown crops will not be deleted', () => {
    const lot = buildSeedLot();

    render(
      <SeedLotDeleteDialog
        isOpen={true}
        lot={lot}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByText('Borrar lote de semilla')).toBeInTheDocument();
    expect(
      screen.getByText(
        '¿Quieres borrar este lote de semilla? Los cultivos ya sembrados con este lote no se borrarán.'
      )
    ).toBeInTheDocument();
  });

  it('calls onConfirm when confirm button is clicked', () => {
    const lot = buildSeedLot();
    const onConfirm = vi.fn();

    render(
      <SeedLotDeleteDialog
        isOpen={true}
        lot={lot}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Borrar lote' }));

    expect(onConfirm).toHaveBeenCalled();
  });

  it('calls onCancel when cancel button is clicked', () => {
    const lot = buildSeedLot();
    const onCancel = vi.fn();

    render(
      <SeedLotDeleteDialog
        isOpen={true}
        lot={lot}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancel).toHaveBeenCalled();
  });
});
