import type { SeedLot } from '../../../src/types/SeedLot/SeedLot';

export const SEED_LOT_ID = '0b7f1c2e-5d4a-4c1b-9f3e-2a6d8e1f4b70';
export const SEED_LOT_PLANT_ID = '5f0c3a8e-1b2d-4e6f-8a9b-0c1d2e3f4a5b';

export function buildSeedLot(overrides: Partial<SeedLot> = {}): SeedLot {
  return {
    id: SEED_LOT_ID,
    plantId: SEED_LOT_PLANT_ID,
    variety: 'Maravilla de las cuatro estaciones',
    origin: 'purchased',
    supplier: 'Vivero del barrio',
    purchasedAt: '2026-02-14',
    expiresAt: '2028-12-31',
    season: '2026',
    notes: 'Sobre abierto en marzo',
    createdAt: '2026-02-14T18:03:11.000Z',
    updatedAt: '2026-02-14T18:03:11.000Z',
    version: 0,
    ...overrides
  };
}

export function seedLotId(index: number): string {
  return `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}
