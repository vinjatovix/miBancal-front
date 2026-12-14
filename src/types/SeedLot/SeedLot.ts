import type { PaginatedResponse } from '../api';

export type SeedLotOrigin = 'purchased' | 'own' | 'exchange';

export interface SeedLot {
  readonly id: string;
  readonly plantId: string;
  readonly variety?: string;
  readonly origin: SeedLotOrigin;
  readonly supplier?: string;
  readonly purchasedAt?: string;
  readonly harvestedAt?: string;
  readonly expiresAt?: string;
  readonly season?: string;
  readonly notes?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly version: number;
}

export interface CreateSeedLot {
  readonly id: string;
  readonly plantId: string;
  readonly variety?: string;
  readonly origin: SeedLotOrigin;
  readonly supplier?: string;
  readonly purchasedAt?: string;
  readonly harvestedAt?: string;
  readonly expiresAt?: string;
  readonly season?: string;
  readonly notes?: string;
}

export interface UpdateSeedLot {
  readonly variety?: string | null;
  readonly origin?: SeedLotOrigin;
  readonly supplier?: string | null;
  readonly purchasedAt?: string | null;
  readonly harvestedAt?: string | null;
  readonly expiresAt?: string | null;
  readonly season?: string | null;
  readonly notes?: string | null;
}

export type SeedLotListPage = PaginatedResponse<SeedLot>;
