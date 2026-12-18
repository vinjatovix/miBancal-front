import type { BedEnvironment, BedType } from '../Bed/Bed';
import type { BedShape } from '../Bed/BedShape';
import type {
  Coordinates,
  CropGrowthStatus
} from '../PlantInstance/PlantInstance';
import type { GreenhouseSummary } from '../Greenhouse/Greenhouse';

export interface BedPosition {
  readonly x: number;
  readonly y: number;
}

export interface LayoutCrop {
  readonly id: string;
  readonly plantId: string;
  readonly position?: Coordinates;
  readonly growthStatus: CropGrowthStatus;
  readonly version: number;
  readonly enteredAt: string;
  readonly seedLotId?: string;
  readonly holeId?: string;
}

export interface PlacedBedSummary {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly shape: BedShape;
  readonly bedType?: BedType;
  readonly environment?: BedEnvironment;
  readonly position: BedPosition;
  readonly rotation: number;
  readonly netOrientation: number;
  readonly crops: readonly LayoutCrop[];
}

export interface UnplacedBedSummary {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly shape: BedShape;
  readonly bedType?: BedType;
  readonly environment?: BedEnvironment;
  readonly position: null;
  readonly rotation: number;
}

export interface LocationLayoutSummary {
  readonly id: string;
  readonly name: string;
  readonly northAngle?: number;
  readonly width: number | null;
  readonly height: number | null;
  readonly version: number;
}

export interface LocationLayoutResponse {
  readonly location: LocationLayoutSummary;
  readonly placedBeds: readonly PlacedBedSummary[];
  readonly unplacedBeds: readonly UnplacedBedSummary[];
  readonly greenhouses: readonly GreenhouseSummary[];
}

export interface LayoutPlacementItem {
  readonly id: string;
  readonly position: BedPosition | null;
  readonly rotation?: number;
}

export interface UpdateLocationLayoutRequest {
  readonly beds?: readonly LayoutPlacementItem[];
  readonly greenhouses?: readonly LayoutPlacementItem[];
}
