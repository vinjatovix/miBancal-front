import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SeedLotList from '../../../../src/pages/seeds/components/SeedLotList/SeedLotList';
import {
  buildSeedLot,
  SEED_LOT_ID,
  SEED_LOT_PLANT_ID
} from '../../../fixtures/seedLots/buildSeedLot';

const TODAY = '2026-12-14';

describe('SeedLotList', () => {
  it('renders plant name, variety, origin, and metadata', () => {
    const lot = buildSeedLot({
      variety: 'Maravilla',
      season: '2026',
      supplier: 'Vivero',
      expiresAt: '2028-12-31'
    });
    const plantNames = new Map([[SEED_LOT_PLANT_ID, 'Lechuga']]);

    render(
      <SeedLotList
        lots={[lot]}
        plantNames={plantNames}
        today={TODAY}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText('Lechuga')).toBeInTheDocument();
    expect(screen.getByText('Maravilla')).toBeInTheDocument();
    expect(screen.getByText('Comprado')).toBeInTheDocument();
    expect(screen.getByText('2026')).toBeInTheDocument();
    expect(screen.getByText('Vivero')).toBeInTheDocument();
    expect(screen.getByText('2028-12-31')).toBeInTheDocument();
  });

  it('renders expired badge when expiresAt is before today', () => {
    const lot = buildSeedLot({ expiresAt: '2025-10-01' });
    const plantNames = new Map([[SEED_LOT_PLANT_ID, 'Lechuga']]);

    render(
      <SeedLotList
        lots={[lot]}
        plantNames={plantNames}
        today={TODAY}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText('Caducado')).toBeInTheDocument();
  });

  it('calls onEdit with the lot when edit button is clicked', () => {
    const lot = buildSeedLot({ id: SEED_LOT_ID });
    const plantNames = new Map([[SEED_LOT_PLANT_ID, 'Lechuga']]);
    const onEdit = vi.fn();

    render(
      <SeedLotList
        lots={[lot]}
        plantNames={plantNames}
        today={TODAY}
        onEdit={onEdit}
        onDelete={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));

    expect(onEdit).toHaveBeenCalledWith(lot);
  });

  it('calls onDelete with the lot when delete button is clicked', () => {
    const lot = buildSeedLot({ id: SEED_LOT_ID });
    const plantNames = new Map([[SEED_LOT_PLANT_ID, 'Lechuga']]);
    const onDelete = vi.fn();

    render(
      <SeedLotList
        lots={[lot]}
        plantNames={plantNames}
        today={TODAY}
        onEdit={vi.fn()}
        onDelete={onDelete}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(onDelete).toHaveBeenCalledWith(lot);
  });
});
