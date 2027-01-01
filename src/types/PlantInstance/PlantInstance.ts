import type { Metadata } from '../Metadata';
import type { PaginationResult } from '../Pagination';

export type CropGrowthStatus =
  'seeded' | 'planted' | 'growing' | 'harvested' | 'dead';
export type PlantInstanceLifecycleStatus = 'active' | 'removed';

export const CROP_END_REASONS = {
  harvested: 'harvested',
  dead: 'dead',
  mistake: 'mistake',
  notGerminated: 'not_germinated',
  thinned: 'thinned'
} as const;

export type CropEndReason =
  (typeof CROP_END_REASONS)[keyof typeof CROP_END_REASONS];

export interface Coordinates {
  readonly x: number;
  readonly y: number;
}

export type PlantCoordinates = Coordinates;

export interface PlacePlantInstance {
  readonly id: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly position?: Coordinates;
  readonly growthStatus?: CropGrowthStatus;
  readonly sownAt: string;
  readonly variety?: string;
  readonly notes?: string;
}

export interface UpdatePlantInstance {
  readonly position?: Coordinates;
  readonly growthStatus?: CropGrowthStatus;
  readonly variety?: string | null;
  readonly notes?: string | null;
}

export interface BoughtSeedling {
  readonly plantedAt: string;
  readonly sownAtEstimated?: true;
  readonly nursery?: string;
}

export interface CropArrival {
  readonly arrivedAt: string;
  readonly sownAtEstimated?: true;
}

interface BoughtSeedlingPlacement {
  readonly plantedAt: string;
  readonly sownAtEstimated?: boolean;
  readonly nursery?: string;
}

export type BoughtSeedlingChange = Partial<
  Omit<BoughtSeedlingPlacement, 'nursery'>
> & {
  readonly nursery?: string | null;
};

export interface PlantInstanceResponse {
  readonly id: string;
  readonly userId: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly position?: Coordinates;
  readonly growthStatus: CropGrowthStatus;
  readonly instanceStatus: PlantInstanceLifecycleStatus;
  readonly sownAt: string;
  readonly sownHere?: true;
  readonly boughtSeedling?: BoughtSeedling;
  readonly arrival?: CropArrival;
  readonly transplantedAt?: string;
  readonly germinatedAt?: string;
  readonly removedAt?: string;
  readonly variety?: string;
  readonly notes?: string;
  readonly metadata: Metadata;
  readonly version: number;
  readonly holeId?: string;
  readonly seedLotId?: string;
  readonly transplants?: readonly TransplantRecord[];
}

export interface TransplantRecord {
  readonly transplantedAt: string;
  readonly fromBedId: string;
  readonly fromLocationId?: string;
  readonly toBedId: string;
  readonly toLocationId?: string;
}

export interface TransplantPlantInstanceItem {
  readonly id: string;
  readonly version: number;
  readonly bedId: string;
  readonly position?: Coordinates;
}

export interface TransplantPlantInstancesRequest {
  readonly transplantedAt: string;
  readonly items: readonly TransplantPlantInstanceItem[];
}

export interface PaginatedPlantInstances {
  readonly data: readonly PlantInstanceResponse[];
  readonly pagination: PaginationResult;
}

export interface BatchPlacePlantInstanceItem {
  readonly id: string;
  readonly plantId: string;
  readonly position?: Coordinates;
  readonly growthStatus?: CropGrowthStatus;
  readonly sownAt: string;
  readonly variety?: string | null;
  readonly notes?: string | null;
  readonly holeId?: string;
  readonly seedLotId?: string;
  readonly sownHere?: boolean;
  readonly boughtSeedling?: BoughtSeedlingPlacement;
}

export interface BatchPlacePlantInstancesRequest {
  readonly bedId: string;
  readonly items: readonly BatchPlacePlantInstanceItem[];
}

export interface BatchUpdatePlantInstanceItem {
  readonly id: string;
  readonly version: number;
  readonly position?: Coordinates;
  readonly growthStatus?: CropGrowthStatus;
  readonly sownAt?: string;
  readonly variety?: string | null;
  readonly notes?: string | null;
  readonly seedLotId?: string | null;
  readonly sownHere?: boolean;
  readonly boughtSeedling?: BoughtSeedlingChange | null;
}

export interface BatchUpdatePlantInstancesRequest {
  readonly items: readonly BatchUpdatePlantInstanceItem[];
}

export interface BatchRemovePlantInstanceItem {
  readonly id: string;
  readonly version: number;
  readonly reason: CropEndReason;
  readonly endedAt?: string;
}

export interface BatchRemovePlantInstancesRequest {
  readonly items: readonly BatchRemovePlantInstanceItem[];
}

export type SpatialConflictErrorDetailKey =
  | 'conflictType'
  | 'itemIndex'
  | 'collidingWithIndex'
  | 'collidingWithCropId'
  | 'cropId'
  | 'bedId'
  | 'greenhouseId'
  | 'rule'
  | 'distance'
  | 'minRequired'
  | 'coordinates'
  | 'bedBounds';

export type SpatialConflictErrorDetail = Readonly<
  Partial<Record<SpatialConflictErrorDetailKey, string>>
> &
  Readonly<Record<string, string>>;

export interface SpatialConflictErrorPayload {
  readonly message: string;
  readonly errors?: SpatialConflictErrorDetail;
}

export interface PayloadTooLargeErrorPayload {
  readonly message: string;
  readonly errors?: Readonly<Record<string, string>>;
}
