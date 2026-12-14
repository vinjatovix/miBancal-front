import type {
  SeedLot,
  SeedLotListPage
} from '../../../src/types/SeedLot/SeedLot';

export interface SeedLotPageOptions {
  readonly page?: number;
  readonly totalPages?: number;
  readonly totalItems?: number;
}

export function buildSeedLotPage(
  data: readonly SeedLot[],
  options: SeedLotPageOptions = {}
): SeedLotListPage {
  return {
    data: [...data],
    pagination: {
      page: options.page ?? 1,
      limit: 20,
      totalPages: options.totalPages ?? 1,
      totalItems: options.totalItems ?? data.length
    }
  };
}
