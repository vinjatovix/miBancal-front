import type { Metadata } from '../Metadata';
import type {
  Coordinates,
  PlantInstanceResponse
} from '../PlantInstance/PlantInstance';
import type { BedShape, BedShapeInput } from './BedShape';

export type {
  BedShape,
  BedShapeInput,
  CircleBedShape,
  KnownBedShapeKind,
  RectangleBedShape
} from './BedShape';

export type {
  CropGrowthStatus,
  PlantCoordinates,
  PlantInstanceLifecycleStatus,
  PlantInstanceResponse
} from '../PlantInstance/PlantInstance';

export const BED_ENVIRONMENTS = ['outdoor', 'greenhouse', 'indoor'] as const;
export type BedEnvironment = (typeof BED_ENVIRONMENTS)[number];

export const BED_TYPES = [
  'in_ground',
  'raised_bed',
  'container',
  'seedbed'
] as const;
export type BedType = (typeof BED_TYPES)[number];

export interface LocationSummary {
  readonly id: string;
  readonly name: string;
  readonly latitude?: number | null;
  readonly longitude?: number | null;
}

export interface Bed {
  readonly id: string;
  readonly userId: string;
  readonly locationId: string | null;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly shape: BedShape;
  readonly position?: Coordinates | null;
  readonly rotation?: number;
  readonly environment?: BedEnvironment | null;
  readonly bedType?: BedType | null;
  readonly latitude?: number | null;
  readonly longitude?: number | null;
  readonly plantInstances: readonly (string | PlantInstanceResponse)[];
  readonly location?: LocationSummary | null;
  readonly metadata: Metadata;
  readonly deleted: boolean;
  readonly deletedAt?: string | null;
  readonly version: number;
}

export interface CreateBedRequest {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly locationId: string;
  readonly shape?: BedShapeInput;
  readonly environment?: BedEnvironment;
  readonly bedType?: BedType;
}

export interface UpdateBedRequest {
  readonly name?: string;
  readonly width?: number;
  readonly height?: number;
  readonly depth?: number;
  readonly locationId?: string;
  readonly shape?: BedShapeInput;
  readonly position?: Coordinates;
  readonly rotation?: number;
  readonly environment?: BedEnvironment | null;
  readonly bedType?: BedType | null;
}
